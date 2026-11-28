(() => {
  'use strict';
  const date = (day) => new Date(Date.UTC(2026, 5, 1 + day)).toISOString().slice(0, 10);
  const list = (values) => (values.length ? values.join(', ') : 'nenhum');
  const unique = (values) => [...new Set(values)];
  const count = (rows, predicate) => rows.filter(predicate).length;
  const aiControls = [
    'Responsável designado',
    'Finalidade e classe delimitadas',
    'Revisão humana',
    'Avaliação do fornecedor',
  ];
  const aiPolicy = [
    ['texto', 'Redigir campanha', 'Pública'],
    ['codigo', 'Revisar código', 'Interna'],
    ['docs', 'Resumir ata', 'Interna'],
  ];
  function aiSeed() {
    const request = (id, tool, purpose, data, department, reason, controls = [], until = null) => ({
      id,
      tool,
      purpose,
      data,
      department,
      reason,
      controls,
      until,
      exception: null,
    });
    return {
      day: 0,
      history: [],
      tools: [
        { id: 'texto', name: 'Assistente de textos', owner: 'Comunicação', evaluated: true },
        { id: 'codigo', name: 'Assistente de programação', owner: 'Engenharia', evaluated: true },
        { id: 'docs', name: 'Leitor de documentos', owner: null, evaluated: false },
      ],
      rows: [
        request(
          'IA-01',
          'docs',
          'Resumir ata',
          'Interna',
          'Operações',
          'Preparar a reunião semanal',
        ),
        request(
          'IA-02',
          'texto',
          'Redigir campanha',
          'Confidencial',
          'Vendas',
          'Preparar campanha antes do lançamento',
        ),
        request(
          'IA-03',
          'texto',
          'Redigir campanha',
          'Pública',
          'Comunicação',
          'Publicar boletim',
          [...aiControls],
          14,
        ),
        request(
          'IA-04',
          'codigo',
          'Revisar código',
          'Interna',
          'Engenharia',
          'Revisar componente',
          [...aiControls],
          -1,
        ),
        request(
          'IA-05',
          'docs',
          'Resumir ata',
          'Dados pessoais fictícios',
          'RH',
          'Revisar ata de atendimento',
        ),
        request('IA-06', 'texto', 'Resumir ata', 'Pública', 'Operações', 'Sintetizar ata pública'),
      ],
    };
  }
  function aiAssessment(s, r) {
    const tool = s.tools.find((t) => t.id === r.tool);
    if (
      !aiPolicy.some(
        ([id, purpose, data]) => id === r.tool && purpose === r.purpose && data === r.data,
      )
    )
      return 'Não permitido';
    return tool.owner && tool.evaluated && aiControls.every((c) => r.controls.includes(c))
      ? 'Permitido'
      : 'Revisão adicional necessária';
  }
  function active(end, day) {
    return end !== null && end > day;
  }
  function aiStatus(s, r) {
    if (active(r.until, s.day)) return 'Autorização vigente';
    if (active(r.exception?.end ?? null, s.day)) return 'Exceção vigente';
    if (r.until !== null || r.exception) return 'Prazo vencido';
    return 'Pendente';
  }
  function aiMetrics(s) {
    const approved = s.tools.filter((t) =>
      s.rows.some((r) => r.tool === t.id && active(r.until, s.day)),
    );
    return {
      Ferramentas: s.tools.length,
      Avaliadas: count(s.tools, (t) => t.evaluated),
      'Sem avaliação': count(s.tools, (t) => !t.evaluated),
      'Ferramentas com aprovação': approved.length,
      'Aprovações restritas a um uso': count(s.rows, (r) => active(r.until, s.day)),
      'Solicitações pendentes': count(s.rows, (r) => aiStatus(s, r) === 'Pendente'),
      'Prazos vencidos': count(s.rows, (r) => aiStatus(s, r) === 'Prazo vencido'),
      'Exceções abertas': count(s.rows, (r) => aiStatus(s, r) === 'Exceção vigente'),
      'Usos propostos fora do escopo': count(s.rows, (r) => aiAssessment(s, r) === 'Não permitido'),
      'Ferramentas sem responsável': count(s.tools, (t) => !t.owner),
      'Controles registrados': s.rows.reduce((n, r) => n + r.controls.length, 0),
    };
  }
  function aiAction(s, r, action, option) {
    const tool = s.tools.find((t) => t.id === r.tool);
    const assessment = aiAssessment(s, r);
    switch (action) {
      case 'audit':
        return 'Inventário auditado em ' + date(s.day) + '. Confira os totais e os responsáveis.';
      case 'evaluate':
        return assessment + '. Critério aplicado à combinação de ferramenta, finalidade e dados.';
      case 'control':
        if (!aiControls.includes(option)) return 'Controle inválido.';
        if (r.controls.includes(option)) return 'Controle já registrado.';
        r.controls.push(option);
        if (option === aiControls[0]) tool.owner ||= r.department;
        if (option === aiControls[3]) tool.evaluated = true;
        return (
          'Evidência fictícia registrada para ' +
          option +
          '. Avaliação atual: ' +
          aiAssessment(s, r) +
          '.'
        );
      case 'authorize':
        if (assessment !== 'Permitido') return 'Autorização recusada. ' + assessment + '.';
        if (active(r.until, s.day)) return 'Autorização já vigente.';
        r.until = s.day + 14;
        r.exception = null;
        return 'Uso autorizado até ' + date(r.until) + ' (exclusive).';
      case 'exception':
        if (
          assessment !== 'Revisão adicional necessária' ||
          !tool.owner ||
          !r.controls.includes(aiControls[2])
        )
          return 'Exceção indisponível. Exige escopo previsto, responsável e revisão humana, com avaliação ainda pendente.';
        if (active(r.exception?.end ?? null, s.day)) return 'Já existe exceção vigente.';
        r.exception = {
          owner: tool.owner,
          reason: r.reason,
          scope: [tool.name, r.purpose, r.data].join(' / '),
          control: aiControls[2],
          end: s.day + 7,
        };
        return (
          'Exceção limitada registrada até ' +
          date(r.exception.end) +
          '. A avaliação continua pendente.'
        );
      case 'advance':
        s.day += 7;
        return 'Data de revisão: ' + date(s.day) + '.';
      case 'review':
        return s.rows.map((row) => row.id + ' · ' + aiStatus(s, row)).join(' | ');
      default:
        return 'Ação inválida.';
    }
  }
  const ai = {
    seed: aiSeed,
    metrics: aiMetrics,
    act: aiAction,
    options: () => aiControls,
    label: (r) => r.id + ' · ' + r.department + ' · ' + r.data,
    report(s, r) {
      const tool = s.tools.find((t) => t.id === r.tool);
      const inventory = s.tools.map(
        (t) =>
          t.name +
          ' · ' +
          (t.owner || 'sem responsável') +
          ' · ' +
          (t.evaluated ? 'avaliada' : 'avaliação pendente') +
          ' · ' +
          (s.rows.some((row) => row.tool === t.id && active(row.until, s.day))
            ? 'aprovação restrita vigente'
            : 'sem aprovação vigente'),
      );
      const exception = r.exception;
      return {
        detail: [
          ...inventory,
          '',
          r.id + ' · ' + tool.name + ' · ' + r.department,
          r.purpose + ' / ' + r.data + ' · ' + r.reason,
          'Responsável: ' + (tool.owner || 'pendente'),
          'Estado: ' + aiStatus(s, r) + ' · ' + aiAssessment(s, r),
          'Controles: ' + list(r.controls),
          exception
            ? 'Exceção: ' +
              [
                exception.reason,
                exception.owner,
                exception.scope,
                exception.control,
                date(exception.end),
              ].join(' · ')
            : 'Sem exceção registrada.',
        ],
        rules: [
          ...aiPolicy.map(
            ([id, p, d]) => s.tools.find((t) => t.id === id).name + ' → ' + p + ' → ' + d,
          ),
          'Demais combinações ficam fora do escopo. Autorização exige os quatro controles. Prazo padrão de 14 dias.',
        ],
        residual: [
          ...s.rows
            .filter((row) => !active(row.until, s.day))
            .map((row) => row.id + ' · ' + aiStatus(s, row) + ' · ' + aiAssessment(s, row)),
          'A revisão documenta o uso declarado. Ferramentas fora do inventário podem passar despercebidas.',
        ],
      };
    },
  };

  const measures = [
    'Designar responsável pelo contrato',
    'Documentar notificação e revisão periódica',
    'Registrar evidências do fornecedor',
    'Limitar compartilhamento a metadados',
    'Verificar dependências declaradas',
  ];
  function vendorSeed() {
    const vendor = (id, name, service, critical, owner = null) => ({
      id,
      name,
      service,
      critical,
      owner,
      controls: [],
      evaluated: false,
      incident: false,
    });
    return {
      day: 0,
      history: [],
      clients: { atlas: 'Empresa Atlas', lume: 'Empresa Lume' },
      rows: [
        vendor('doc', 'Oficina de documentos', 'Processamento de pedidos', true, 'Operações'),
        vendor('sync', 'Ponte de integração', 'Integração de cadastros', true),
        vendor('store', 'Arquivo de apoio', 'Armazenamento documental', true),
        vendor('desk', 'Mesa de suporte', 'Atendimento interno', false, 'Suporte'),
      ],
      edges: [
        { from: 'atlas', to: 'doc', data: ['Documentos internos', 'Metadados'], verified: true },
        { from: 'lume', to: 'sync', data: ['Cadastros', 'Metadados'], verified: true },
        { from: 'doc', to: 'store', data: ['Documentos internos', 'Metadados'], verified: true },
        { from: 'sync', to: 'store', data: ['Metadados'], verified: false },
        { from: 'atlas', to: 'desk', data: ['Chamados'], verified: true },
      ],
    };
  }
  // Keep data lineage along each path. Only records common to every handoff can reach its end.
  function paths(s, from, target, visited = [from], data = null, verified = true) {
    if (from === target) return [{ nodes: visited, data: data || [], verified }];
    return s.edges
      .filter((e) => e.from === from && !visited.includes(e.to))
      .flatMap((e) =>
        paths(
          s,
          e.to,
          target,
          [...visited, e.to],
          data === null ? e.data : data.filter((d) => e.data.includes(d)),
          verified && e.verified,
        ),
      );
  }
  const entities = (s) => ({
    ...s.clients,
    ...Object.fromEntries(s.rows.map((r) => [r.id, r.name])),
  });
  function vendorReach(s, r) {
    return Object.keys(s.clients).flatMap((id) => paths(s, id, r.id));
  }
  function vendorMetrics(s) {
    const direct = unique(s.edges.filter((e) => Object.hasOwn(s.clients, e.from)).map((e) => e.to));
    const notified = s.rows.filter((r) => r.incident);
    return {
      'Prestadores diretos': direct.length,
      'Subfornecedores conhecidos': unique(
        s.edges.filter((e) => !Object.hasOwn(s.clients, e.from)).map((e) => e.to),
      ).length,
      'Dependências de serviços críticos': count(
        s.edges,
        (e) => s.rows.find((r) => r.id === e.to)?.critical,
      ),
      'Relações por verificar': count(s.edges, (e) => !e.verified),
      'Avaliações completas': count(s.rows, (r) => r.evaluated),
      'Avaliações pendentes': count(s.rows, (r) => !r.evaluated),
      'Relações sem responsável': count(s.rows, (r) => !r.owner),
      'Contratos sem fluxo de notificação': count(s.rows, (r) => !r.controls.includes(measures[1])),
      'Categorias compartilhadas': unique(s.edges.flatMap((e) => e.data)).length,
      'Medidas registradas': s.rows.reduce((n, r) => n + r.controls.length, 0),
      'Incidentes acompanhados': notified.length,
      'Empresas com exposição potencial documentada': unique(
        notified.flatMap((r) =>
          vendorReach(s, r)
            .filter((p) => p.verified && p.data.length)
            .map((p) => p.nodes[0]),
        ),
      ).length,
    };
  }
  function impactLines(s, r) {
    const names = entities(s);
    return Object.entries(s.clients).flatMap(([id, name]) => {
      const routes = paths(s, id, r.id);
      if (!routes.length) return [name + ' · sem dependência conhecida.'];
      return routes.map(
        (p) =>
          p.nodes.map((k) => names[k]).join(' → ') +
          ' · ' +
          r.service +
          ' · ' +
          list(p.data) +
          ' · ' +
          (!p.verified
            ? 'relação por verificar; alcance indeterminado'
            : r.incident
              ? 'exposição potencial; efeito no cliente por confirmar'
              : 'dependência documentada'),
      );
    });
  }
  function vendorAction(s, r, action, option) {
    switch (action) {
      case 'audit':
        return 'Inventário e dependências contabilizados. Confira a comparação.';
      case 'incident':
        if (r.incident) return 'Comunicado já em acompanhamento.';
        r.incident = true;
        r.atNotice = impactLines(s, r);
        return (
          'Comunicado fictício recebido: indisponibilidade confirmada somente no serviço ' +
          r.service +
          '. Efeitos em clientes estão em investigação.'
        );
      case 'map':
        return impactLines(s, r).join(' | ');
      case 'control':
        if (!measures.includes(option)) return 'Medida inválida.';
        if (r.controls.includes(option)) return 'Medida já registrada.';
        if (option === measures[4] && !s.edges.some((e) => e.to === r.id || e.from === r.id))
          return 'Nenhum vínculo declarado.';
        r.controls.push(option);
        if (option === measures[0]) r.owner ||= 'Gestão de contratos';
        if (option === measures[3])
          for (const e of s.edges.filter((e) => e.to === r.id))
            e.data = e.data.filter((d) => d === 'Metadados');
        if (option === measures[4])
          for (const e of s.edges.filter((e) => e.to === r.id || e.from === r.id))
            e.verified = true;
        return option + ' · registro atualizado. O serviço continua na cadeia.';
      case 'evaluate':
        if (
          !r.owner ||
          !r.controls.includes(measures[1]) ||
          !r.controls.includes(measures[2]) ||
          s.edges.some((e) => (e.from === r.id || e.to === r.id) && !e.verified)
        )
          return 'Avaliação pendente. Confira responsável, notificação, evidências e vínculos.';
        r.evaluated = true;
        return 'Avaliação documentada com evidências fictícias e revisão periódica.';
      case 'review':
        return 'Risco reavaliado. ' + impactLines(s, r).join(' | ');
      default:
        return 'Ação inválida.';
    }
  }
  const vendors = {
    seed: vendorSeed,
    act: vendorAction,
    metrics: vendorMetrics,
    label: (r) => r.name,
    options: () => measures,
    report(s, r) {
      const names = entities(s);
      const links = s.edges.filter((e) => e.from === r.id || e.to === r.id);
      return {
        detail: [
          r.name +
            ' · ' +
            r.service +
            ' · ' +
            (r.critical ? 'serviço crítico' : 'serviço de apoio'),
          'Responsável: ' + (r.owner || 'pendente'),
          'Avaliação: ' + (r.evaluated ? 'documentada' : 'pendente'),
          'Medidas: ' + list(r.controls),
          ...links.map(
            (e) =>
              names[e.from] +
              ' → ' +
              names[e.to] +
              ' · ' +
              list(e.data) +
              ' · ' +
              (e.verified ? 'documentada' : 'por verificar'),
          ),
        ],
        rules: [
          'Para concluir a avaliação, documente responsável, fluxo de notificação, evidências e vínculos diretos conhecidos.',
          'A limitação de compartilhamento retira conteúdo dos próximos envios ao fornecedor. A dependência operacional continua.',
        ],
        residual: [
          r.incident
            ? 'Comunicado aberto. Impacto confirmado no serviço do prestador.'
            : 'Sem incidente registrado.',
          ...(r.incident ? ['Na data do comunicado:', ...r.atNotice, 'Após os controles:'] : []),
          ...impactLines(s, r),
          'O mapa acompanha os fluxos declarados. Histórico de dados já enviados e vínculos desconhecidos exigem investigação.',
        ],
      };
    },
  };

  const roles = {
    Comercial: ['CRM · editar', 'Documentos · ler'],
    Financeiro: ['ERP · ler', 'Financeiro · aprovar', 'Documentos · ler'],
    Integração: ['ERP · ler'],
    Administração: ['ERP · administrar'],
  };
  const permissions = unique(Object.values(roles).flat());
  const identity = (id, name, job, assigned, extra = [], active = true, service = false) => ({
    id,
    name,
    job,
    assigned,
    extra,
    active,
    service,
    owner: service ? null : 'Coordenação de ' + job,
    denied: [],
    reviews: [],
    revocations: 0,
    purpose: service ? 'Conciliar pedidos do ERP' : 'Atividades de ' + job,
  });
  function accessSeed() {
    return {
      day: 0,
      history: [],
      rows: [
        identity('ID-01', 'Analista Lua', 'Comercial', ['Comercial']),
        identity(
          'ID-02',
          'Analista Sol',
          'Financeiro',
          ['Comercial'],
          [{ p: 'CRM · editar', reason: null, end: null }],
        ),
        identity('ID-03', 'Analista Mar', 'Comercial', ['Comercial'], [], false),
        identity(
          'ID-04',
          'Serviço de conciliação',
          'Integração',
          ['Integração', 'Administração'],
          [],
          true,
          true,
        ),
      ],
    };
  }
  function accessCheck(s, r) {
    const inherited = unique(r.assigned.flatMap((role) => roles[role]));
    const direct = r.extra.filter((g) => g.end === null || active(g.end, s.day));
    const effective = unique([...inherited, ...direct.map((g) => g.p)]).filter(
      (p) => !r.denied.includes(p),
    );
    const needed = r.active ? roles[r.job] : [];
    return {
      inherited,
      direct,
      effective,
      needed,
      excess: effective.filter((p) => !needed.includes(p)),
      missing: needed.filter((p) => !effective.includes(p)),
      adequate: effective.filter((p) => needed.includes(p)),
      unjustified: unique(
        direct.filter((g) => !g.reason && effective.includes(g.p)).map((g) => g.p),
      ),
    };
  }
  function accessMetrics(s) {
    const checks = s.rows.map((r) => accessCheck(s, r));
    const total = (key) => checks.reduce((n, c) => n + c[key].length, 0);
    return {
      'Identidades cadastradas': s.rows.length,
      Ativas: count(s.rows, (r) => r.active),
      Desligadas: count(s.rows, (r) => !r.active),
      'Permissões efetivas': total('effective'),
      Necessárias: total('needed'),
      Excedentes: total('excess'),
      Ausentes: total('missing'),
      'Acessos necessários preservados': total('adequate'),
      'Sem justificativa direta': total('unjustified'),
      'Revogações executadas': s.rows.reduce((n, r) => n + r.revocations, 0),
      'Sem responsável': count(s.rows, (r) => !r.owner),
      'Identidades com revisão pendente': count(s.rows, (r) => {
        const c = accessCheck(s, r);
        return (
          !r.owner ||
          c.missing.length + c.excess.length + c.unjustified.length > 0 ||
          r.reviews.length > 0
        );
      }),
    };
  }
  function accessAction(s, r, action, p) {
    const c = accessCheck(s, r);
    if (['grant', 'revoke', 'justify', 'exception'].includes(action) && !permissions.includes(p))
      return 'Permissão inválida.';
    switch (action) {
      case 'audit':
        return 'Acessos calculados pela união das concessões diretas e herdadas, descontando revogações e prazos vencidos.';
      case 'inspect':
        return 'Excedentes: ' + list(c.excess) + '. Ausentes: ' + list(c.missing) + '.';
      case 'hire':
        if (s.rows.some((row) => row.id === 'ID-05'))
          return 'Admissão de Analista Céu já registrada.';
        s.rows.push(identity('ID-05', 'Analista Céu', 'Comercial', []));
        return 'Admissão registrada para Analista Céu (ID-05). As permissões necessárias aguardam aprovação.';
      case 'move':
        if (!r.active || r.service) return 'Mudança disponível apenas para funcionário ativo.';
        r.job = r.job === 'Comercial' ? 'Financeiro' : 'Comercial';
        r.purpose = 'Atividades de ' + r.job;
        r.owner = 'Coordenação de ' + r.job;
        return (
          'Transferência para ' +
          r.job +
          '. Necessidades recalculadas; concessões anteriores aguardam revisão.'
        );
      case 'grant':
        if (!c.needed.includes(p) || !r.owner)
          return 'Aprovação recusada: confira necessidade atual e responsável.';
        if (c.adequate.includes(p) && !c.unjustified.includes(p))
          return 'Acesso necessário já vigente.';
        r.denied = r.denied.filter((v) => v !== p);
        r.extra = r.extra.filter((g) => g.p !== p);
        if (!c.inherited.includes(p)) r.extra.push({ p, reason: r.purpose, end: s.day + 7 });
        r.reviews = r.reviews.filter((v) => v.p !== p);
        return (
          p +
          ' aprovado por ' +
          r.owner +
          ' para ' +
          r.purpose +
          (c.inherited.includes(p)
            ? ' pelo papel atribuído.'
            : ' até ' + date(s.day + 7) + ' (exclusive).')
        );
      case 'revoke':
        if (!c.excess.includes(p)) return 'Revogação requer acesso efetivo excedente.';
        r.denied.push(p);
        r.extra = r.extra.filter((g) => g.p !== p);
        r.reviews = r.reviews.filter((v) => v.p !== p);
        r.revocations++;
        return p + ' revogado em todas as origens para esta identidade.';
      case 'justify':
      case 'exception': {
        if (!c.effective.includes(p) || !r.active)
          return 'Revisão exige identidade ativa com acesso efetivo.';
        if (action === 'exception' && !c.excess.includes(p))
          return 'Exceção exige acesso fora da necessidade atual.';
        const type = action === 'exception' ? 'Exceção em análise' : 'Justificativa solicitada';
        if (r.reviews.some((v) => v.type === type && v.p === p)) return 'Revisão já registrada.';
        r.reviews.push({ type, p, end: s.day + 7 });
        return (
          type + ' para ' + p + '. Prazo ' + date(s.day + 7) + '. A decisão permanece pendente.'
        );
      }
      case 'advance':
        s.day += 7;
        return 'Referência atual: ' + date(s.day) + '.';
      case 'exit':
        if (r.service || !r.active) return 'Desligamento disponível apenas para funcionário ativo.';
        r.active = false;
        return 'Vínculo encerrado. Confira as permissões ainda atribuídas e execute o desprovisionamento.';
      case 'deprovision':
        if (r.active || r.service) return 'Desprovisionamento exige funcionário desligado.';
        r.revocations += c.effective.length;
        r.assigned = [];
        r.extra = [];
        r.denied = [];
        r.reviews = [];
        return (
          'Desprovisionamento registrado. Permissões efetivas removidas: ' +
          c.effective.length +
          '.'
        );
      case 'service':
        if (!r.service) return 'Selecione uma conta de serviço.';
        r.owner = 'Equipe de integrações';
        return (
          'Responsável registrado. Finalidade: ' +
          r.purpose +
          '. Escopo: ' +
          list(c.needed) +
          '. Revise separadamente os excedentes.'
        );
      default:
        return 'Ação inválida.';
    }
  }
  const access = {
    seed: accessSeed,
    act: accessAction,
    metrics: accessMetrics,
    label: (r) => r.name,
    options: () => permissions,
    report(s, r) {
      const c = accessCheck(s, r);
      return {
        detail: [
          r.id +
            ' · ' +
            r.name +
            ' · ' +
            (r.service
              ? 'conta de serviço'
              : r.active
                ? 'funcionário ativo'
                : 'funcionário desligado'),
          'Função / área: ' + r.job + ' · ' + r.purpose,
          'Responsável: ' + (r.owner || 'pendente'),
          'Papéis: ' + list(r.assigned),
          'Herdadas dos papéis: ' + list(c.inherited),
          'Diretas: ' +
            list(
              r.extra.map(
                (g) =>
                  g.p +
                  ' (' +
                  (g.reason || 'sem justificativa') +
                  ', ' +
                  (g.end === null ? 'sem prazo' : 'até ' + date(g.end)) +
                  ')',
              ),
            ),
          'Revogações individuais: ' + list(r.denied),
          'Acesso efetivo: ' + list(c.effective),
        ],
        rules: [
          'Necessárias à função atual: ' + list(c.needed),
          'Uma revogação individual prevalece sobre todos os papéis. Aprovação direta tem validade de sete dias. A transferência preserva concessões para revisão.',
        ],
        residual: [
          'Adequadas: ' + list(c.adequate),
          'Excedentes: ' + list(c.excess),
          'Ausentes: ' + list(c.missing),
          'Sem justificativa: ' + list(c.unjustified),
          ...r.reviews.map(
            (v) =>
              v.type +
              ' · ' +
              v.p +
              ' · ' +
              (active(v.end, s.day) ? 'prazo até ' : 'prazo vencido em ') +
              date(v.end),
          ),
          !r.active && c.effective.length
            ? 'Desprovisionamento pendente.'
            : 'O exercício cobre apenas os sistemas inventariados.',
        ],
      };
    },
  };

  const labs = { ai, vendors, access };
  function mount(panel) {
    const lab = labs[panel.dataset.governance];
    const records = panel.querySelector('[name="record"]'),
      options = panel.querySelector('[name="option"]');
    const feedback = panel.querySelector('[data-feedback]');
    let state, baseline;
    function render() {
      const r = state.rows.find((row) => row.id === records.value);
      if (!r) {
        feedback.textContent = 'Selecione um registro válido.';
        return;
      }
      if (lab === access) {
        const guide = panel.querySelector('[data-identity-guide]');
        guide.textContent =
          r.name +
          ' · ' +
          (r.service
            ? 'conta de serviço. Revise a finalidade e o responsável.'
            : r.active
              ? 'funcionário ativo. Comece por verificar o menor privilégio.'
              : 'funcionário desligado. Confira os acessos restantes antes de desprovisionar.');
        const allowed = {
          move: r.active && !r.service,
          exit: r.active && !r.service,
          deprovision: !r.active && !r.service,
          service: r.service,
        };
        for (const [key, enabled] of Object.entries(allowed))
          panel.querySelector('[data-decision="' + key + '"]').disabled = !enabled;
      }
      const current = lab.metrics(state);
      const report = lab.report(state, r);
      report.comparison = Object.entries(current).map(
        ([label, n]) => label + ' · ' + baseline[label] + ' → ' + n,
      );
      report.history = state.history.length
        ? state.history.slice().reverse()
        : ['Nenhuma decisão registrada.'];
      for (const [key, lines] of Object.entries(report)) {
        panel.querySelector('[data-report="' + key + '"]').textContent = lines.join('\n');
      }
    }
    function reset() {
      state = lab.seed();
      baseline = lab.metrics(state);
      records.replaceChildren(...state.rows.map((r) => new Option(lab.label(r), r.id)));
      options.replaceChildren(...lab.options().map((v) => new Option(v, v)));
      feedback.textContent = 'Cenário inicial · ' + date(state.day) + '.';
      render();
    }
    records.addEventListener('change', () => {
      feedback.textContent =
        'Registro selecionado: ' + (records.selectedOptions[0]?.textContent || 'inválido') + '.';
      render();
    });
    panel.addEventListener('click', (event) => {
      const action = event.target.closest('[data-decision]')?.dataset.decision;
      if (!action) return;
      if (action === 'reset') {
        reset();
        return;
      }
      const r = state.rows.find((row) => row.id === records.value);
      if (!r) {
        feedback.textContent = 'Selecione um registro válido.';
        return;
      }
      const message = lab.act(state, r, action, options.value);
      if (records.options.length !== state.rows.length) {
        records.replaceChildren(...state.rows.map((row) => new Option(lab.label(row), row.id)));
        records.value = state.rows.at(-1).id;
      }
      state.history.push(
        date(state.day) +
          ' · Comitê fictício · ' +
          (action === 'hire' ? 'ID-05' : r.id) +
          ' · ' +
          message,
      );
      feedback.textContent = message;
      render();
    });
    reset();
  }
  if (typeof document !== 'undefined')
    document.querySelectorAll('[data-governance]').forEach(mount);
  if (typeof module !== 'undefined' && module.exports)
    module.exports = { labs, paths, accessCheck, aiAssessment, aiStatus };
})();
