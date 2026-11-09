import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import { jwtVerify } from 'jose';
import { enregistrerVisite, jourBruxelles } from '../src/lib/visite.js';
import { calculerRevisions } from '../src/lib/revisions.js';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Un nœud "chapitre" (parent d'un autre nœud) n'a pas de contenu propre à faire
// travailler à l'élève — on le retire du parcours socratique. La hiérarchie reste
// visible côté enseignant uniquement (chantier séparé pour la navigation élève).
export function filtrerNoeudsParcours(nodes) {
  const parentIds = new Set(nodes.filter(n => n.parent_id).map(n => n.parent_id));
  return nodes.filter(n => !parentIds.has(n.id));
}

// Les concepts essentiels passent en premier dans le parcours élève ; à priorité
// égale, l'ordre de création choisi par l'enseignant est conservé (tri stable).
export function trierParPriorite(nodes) {
  const rang = n => (n.priority === 'complementaire' ? 1 : 0);
  return [...nodes].sort((a, b) => rang(a) - rang(b));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const supabase = createClient(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const jwtSecret = new TextEncoder().encode(process.env.JWT_SECRET);

  const { token, learner_code } = req.body;
  if (!token) return res.status(400).json({ error: 'token requis' });

  let payload;
  try {
    const result = await jwtVerify(token, jwtSecret);
    payload = result.payload;
  } catch {
    return res.status(401).json({ error: 'Token invalide ou expiré' });
  }

  const { space_id } = payload;
  // learner_code peut venir du body (saisie manuelle) ou du JWT
  const code = learner_code || payload.learner_code || null;

  const { data: space } = await supabase
    .from('corpus_spaces')
    .select('name, pedagogical_mode, flashcard_deck_id')
    .eq('id', space_id)
    .single();

  if (!space) {
    return res.status(200).json({
      notions: [], total: 0, space_name: '', reason: 'space_not_found',
      has_curriculum: false, previous_notions: [], last_session_date: null,
      flashcard_deck_id: null,
    });
  }
  if (space.pedagogical_mode !== 'socratique') {
    return res.status(200).json({
      notions: [], total: 0, space_name: space.name, reason: `mode_${space.pedagogical_mode}`,
      has_curriculum: false, previous_notions: [], last_session_date: null,
      flashcard_deck_id: null,
    });
  }

  // SOURCE A : curriculum_nodes (seule source qui active les bookends)
  const { data: nodesRaw } = await supabase
    .from('corpus_curriculum_nodes')
    .select('id, concept, definition, parent_id, priority')
    .eq('space_id', space_id)
    .order('created_at');

  const nodes = trierParPriorite(filtrerNoeudsParcours(nodesRaw || []));

  if (nodes.length > 0) {
    // Récupérer les sessions précédentes si learner_code connu
    let previousNotions = [];
    let lastSessionDate = null;
    let messagesPourRevisions = [];
    let visitCount = null;

    if (code) {
      // Dernière valeur notion_acquired par concept pour ce code × espace
      const { data: prevMsgs } = await supabase
        .from('corpus_messages')
        .select('notion_concept, notion_acquired, created_at')
        .eq('space_id', space_id)
        .eq('learner_code', code)
        .not('notion_concept', 'is', null)
        .order('created_at', { ascending: false });

      // Messages acquis seuls : la date de maîtrise survit à la limite de 1000 lignes
      const { data: messagesAcquis } = await supabase
        .from('corpus_messages')
        .select('notion_concept, created_at')
        .eq('space_id', space_id)
        .eq('learner_code', code)
        .eq('notion_acquired', true)
        .order('created_at', { ascending: true });

      messagesPourRevisions = [
        ...(prevMsgs || []),
        ...(messagesAcquis || []).map(m => ({ ...m, notion_acquired: true })),
      ];

      visitCount = await enregistrerVisite(supabase, { space_id, code, jour: jourBruxelles() });

      if (prevMsgs && prevMsgs.length > 0) {
        // Date de la dernière session
        lastSessionDate = prevMsgs[0].created_at;

        // Dernière valeur notion_acquired par concept (first = most recent)
        const seen = new Set();
        for (const m of prevMsgs) {
          if (!seen.has(m.notion_concept) && m.notion_acquired !== null) {
            seen.add(m.notion_concept);
            previousNotions.push({
              concept: m.notion_concept,
              acquired: m.notion_acquired,
            });
          }
        }
      }
    }

    return res.status(200).json({
      notions: nodes.map(n => ({ concept: n.concept, definition: n.definition || '' })),
      total: nodes.length,
      space_name: space.name,
      flashcard_deck_id: space.flashcard_deck_id || null,
      has_curriculum: true,
      previous_notions: previousNotions,
      last_session_date: lastSessionDate,
      revisions: calculerRevisions(nodes, messagesPourRevisions),
      visit_count: visitCount,
    });
  }

  // SOURCE B : extraction Claude — bookends désactivés (has_curriculum: false)
  const { data: chunks } = await supabase
    .from('corpus_chunks')
    .select('content')
    .eq('space_id', space_id)
    .limit(20);

  if (!chunks || chunks.length === 0) {
    return res.status(200).json({
      notions: [], total: 0, space_name: space.name, reason: 'no_chunks',
      has_curriculum: false, previous_notions: [], last_session_date: null,
      flashcard_deck_id: null,
    });
  }

  const excerpt = chunks.map(c => c.content.slice(0, 400)).join('\n---\n');

  try {
    const response = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2048,
      messages: [{
        role: 'user',
        content: `Analyse ces extraits de cours et identifie TOUTES les notions-clés que l'apprenant doit comprendre. Il peut y en avoir 1 comme 20 — adapte-toi au contenu, sans limite artificielle.\n\n${excerpt}\n\nRéponds en JSON strict uniquement, sans texte avant ou après :\n[{"concept": "...", "definition": "..."}]`,
      }],
    });

    const raw = response.content[0].text.trim()
      .replace(/^```json\s*/i, '').replace(/\s*```$/, '');
    const parsed = JSON.parse(raw);
    const notions = Array.isArray(parsed)
      ? parsed.filter(n => n.concept).map(n => ({ concept: n.concept, definition: n.definition || '' }))
      : [];

    const reason = notions.length === 0 ? 'extraction_empty' : undefined;
    return res.status(200).json({
      notions, total: notions.length, space_name: space.name,
      flashcard_deck_id: space.flashcard_deck_id || null,
      has_curriculum: false, previous_notions: [], last_session_date: null,
      ...(reason && { reason }),
    });
  } catch (err) {
    console.error('[chat-init] notion extraction failed:', err.message);
    return res.status(200).json({
      notions: [], total: 0, space_name: space.name, reason: `extraction_error: ${err.message}`,
      has_curriculum: false, previous_notions: [], last_session_date: null,
      flashcard_deck_id: null,
    });
  }
}
