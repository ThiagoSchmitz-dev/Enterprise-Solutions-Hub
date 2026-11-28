const byOrder = (left, right) => left.order - right.order;
const publishedProject = (p) => p.publication === 'published' && p.researchStage === 'approved';
const evidenceFields = ['current', 'forecast', 'professionalDemand'];
const narrativeFields = [
  'statement',
  'whoExperiences',
  'whyItOccurs',
  'whyItMatters',
  'consequences',
  'valueOfSolving',
];

function citations(ids, sources) {
  return (ids ?? []).map((id) => {
    const source = sources.get(id);
    return { id, title: source?.title ?? null, url: source?.url ?? null };
  });
}

function problemContent(problem, sources) {
  const fields = Object.fromEntries(narrativeFields.map((key) => [key, problem?.[key] ?? null]));
  const evidence = Object.fromEntries(
    evidenceFields.map((key) => {
      const item = problem?.evidence?.[key];
      return [
        key,
        item
          ? {
              text: item.text ?? null,
              classification: item.classification ?? null,
              citations: citations(item.sourceIds, sources),
            }
          : null,
      ];
    }),
  );
  const materials = problem?.materials;
  return {
    ...fields,
    evidence,
    materials: materials
      ? { text: materials.text ?? null, citations: citations(materials.sourceIds, sources) }
      : null,
  };
}

// Apenas encaminha uma referência para verificação futura. Nunca habilita execução.
function referenceForVerification(project, demonstrations) {
  const ref = project.solution?.demonstration;
  const demo = demonstrations.get(ref);
  if (
    !publishedProject(project) ||
    !demo ||
    demo.projectId !== project.id ||
    demo.status !== 'published'
  )
    return null;
  return demo.specification && demo.implementation ? ref : null;
}

export function buildSolutionsViewModel(catalog, mode) {
  if (mode !== 'review' && mode !== 'public') throw new RangeError('Modo de visibilidade inválido');
  const sources = new Map(catalog.sources.map((s) => [s.id, s]));
  const demos = new Map(catalog.demonstrations.map((d) => [d.id, d]));
  const areas = [...catalog.areas].sort(byOrder).map((a) => ({
    id: a.id,
    order: a.order,
    name: a.displayName['pt-BR'],
    projects: [],
  }));
  const areaById = new Map(areas.map((a) => [a.id, a]));
  const contentByProjectId = Object.create(null);
  let projectCount = 0;
  for (const p of catalog.projects) {
    if (mode === 'public' && !publishedProject(p)) continue;
    const area = areaById.get(p.primaryAreaId);
    if (!area) throw new Error('Área primária desconhecida para ' + p.id);
    area.projects.push({
      id: p.id,
      order: p.order,
      title: p.publicTitle ?? p.title,
      primaryAreaId: p.primaryAreaId,
      researchStage: p.researchStage,
      publication: p.publication,
    });
    const content = {
      problem: problemContent(p.problem, sources),
      solution: {
        concept: p.solution?.concept ?? null,
        maturity: p.solution?.maturity ?? null,
        demonstrationRefForVerification: referenceForVerification(p, demos),
      },
    };
    if (mode === 'review') {
      const proposal = catalog.demonstrations.find((d) => d.projectId === p.id);
      content.review = {
        researchRef: p.researchRef,
        validation: structuredClone(p.validation),
        overlapGroupIds: catalog.overlapGroups
          .filter((g) => g.members.includes(p.id))
          .map((g) => g.id),
        demonstration: proposal ? { id: proposal.id, status: proposal.status } : null,
      };
    }
    contentByProjectId[p.id] = content;
    projectCount++;
  }
  for (const area of areas) area.projects.sort(byOrder);
  return { mode, areas, projectCount, contentByProjectId };
}

const initialState = () => ({ activeAreaId: null, activeProjectId: null, activeSection: null });
const emptyPanel = (status, state = initialState()) => ({
  status,
  state,
  project: null,
  content: null,
});

export function resolveSolutionsPanel(view, state = initialState()) {
  if (!state) return emptyPanel('unavailable');
  const { activeAreaId, activeProjectId, activeSection } = state;
  if (activeAreaId === null && activeProjectId === null && activeSection === null) {
    return emptyPanel(view.projectCount ? 'initial' : 'empty');
  }
  const area = view.areas.find((a) => a.id === activeAreaId);
  if (!area) return emptyPanel('unavailable');
  if (activeProjectId === null && activeSection === null) {
    return emptyPanel(area.projects.length ? 'expanded' : 'empty_area', {
      ...initialState(),
      activeAreaId,
    });
  }
  const project = area.projects.find((p) => p.id === activeProjectId);
  if (!project || !['problem', 'solution'].includes(activeSection))
    return emptyPanel('unavailable');
  return {
    status: 'selected',
    state: { activeAreaId, activeProjectId, activeSection },
    project,
    content: view.contentByProjectId[project.id][activeSection],
  };
}

export function transitionSolutions(view, state, action) {
  const current = resolveSolutionsPanel(view, state);
  if (current.status === 'unavailable') return current;
  const { activeAreaId } = current.state;
  switch (action?.type) {
    case 'toggleArea':
      if (!view.areas.some((a) => a.id === action.id)) return emptyPanel('unavailable');
      return resolveSolutionsPanel(view, {
        ...initialState(),
        activeAreaId: action.id === activeAreaId ? null : action.id,
      });
    case 'selectProject':
      return resolveSolutionsPanel(view, {
        activeAreaId,
        activeProjectId: action.id,
        activeSection: 'problem',
      });
    case 'selectSection':
      if (!['problem', 'solution'].includes(action.section)) return emptyPanel('unavailable');
      if (!current.project) return current;
      return resolveSolutionsPanel(view, { ...current.state, activeSection: action.section });
    default:
      return emptyPanel('unavailable');
  }
}
