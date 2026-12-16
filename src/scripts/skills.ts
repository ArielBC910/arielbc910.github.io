type GraphNode = {
  id: string;
  label: string;
  kind: string;
  subtitle: string;
  links: { label: string; href: string }[];
  skills?: string[];
};

function svgElement<K extends keyof SVGElementTagNameMap>(tag: K) {
  return document.createElementNS('http://www.w3.org/2000/svg', tag);
}

export function mountSkills(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('.skill-stage');
  const svg = stage?.querySelector('svg');
  const choice = root.querySelector<HTMLSelectElement>('select');
  const detail = root.querySelector<HTMLElement>('.skill-detail');
  const title = detail?.querySelector('h3');
  const subtitle = detail?.querySelector('p');
  const list = detail?.querySelector('ul');
  if (!stage || !svg || !choice || !detail || !title || !subtitle || !list || !root.dataset.skillGraph ||
    !('ResizeObserver' in window)) return;

  const graph: GraphNode[] = JSON.parse(root.dataset.skillGraph);
  const projects = graph.filter(node => node.kind === 'project');
  const skills = graph.filter(node => node.kind !== 'project');
  const distributed = [skills, projects].flatMap(group =>
    group.map((node, index) => ({ node, position: (index + .5) / group.length })))
    .sort((a, b) => a.position - b.position);
  const nodes = distributed.map(({ node }, index) => {
    const point = svgElement('g');
    const hit = svgElement('circle');
    const halo = svgElement('circle');
    const star = svgElement('circle');
    const caption = svgElement('text');
    const project = node.kind === 'project';
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    const y = 1 - 2 * (index + .5) / graph.length;
    const ring = Math.sqrt(1 - y * y);
    const radius = project ? 126 : 174;
    point.dataset.node = node.id;
    point.dataset.kind = node.kind;
    point.classList.add('skill-point');
    hit.setAttribute('r', project ? '22' : '17');
    hit.classList.add('skill-hit');
    halo.setAttribute('r', project ? '15' : '11');
    halo.classList.add('skill-halo');
    star.setAttribute('r', project ? '7' : '5');
    star.classList.add('skill-star');
    caption.setAttribute('y', project ? '23' : '19');
    caption.setAttribute('pointer-events', 'none');
    caption.textContent = node.label === 'Huertos Medicinales Comunitarios' ? 'Huertos Medicinales' : node.label;
    point.append(hit, halo, star, caption);
    return { ...node, point, caption, x: Math.cos(angle) * ring * radius, y: y * radius, z: Math.sin(angle) * ring * radius, px: 0, py: 0, depth: 0, perspective: 1 };
  });
  const byId = new Map(nodes.map(node => [node.id, node]));
  const edges = nodes.flatMap(from => (from.skills ?? []).flatMap(id => {
    const to = byId.get(id);
    if (!to) return [];
    const line = svgElement('line');
    svg.append(line);
    return [{ from, to, line }];
  }));
  const pointLayer = svgElement('g');
  pointLayer.dataset.layer = 'skill-points';
  svg.append(pointLayer);
  nodes.forEach(({ point }) => pointLayer.append(point));

  const initial = { yaw: -.30, pitch: .18, zoom: 1 };
  let { yaw, pitch, zoom } = initial;
  let width = 0;
  let height = 0;
  let filter = 'all';
  let selected = '';
  let frame = 0;
  let depthOrder = "";

  function paint() {
    frame = 0;
    const scale = Math.min(width / 420, height / 395) * zoom;
    const sinYaw = Math.sin(yaw);
    const cosYaw = Math.cos(yaw);
    const sinPitch = Math.sin(pitch);
    const cosPitch = Math.cos(pitch);
    const selection = byId.get(selected);
    const related = new Set<string>();
    if (selection) {
      related.add(selection.id);
      edges.forEach(({ from, to }) => {
        if (from === selection) related.add(to.id);
        if (to === selection) related.add(from.id);
      });
    }
    nodes.forEach(node => {
      const x = node.x * cosYaw - node.z * sinYaw;
      const z = node.x * sinYaw + node.z * cosYaw;
      const y = node.y * cosPitch - z * sinPitch;
      node.depth = node.y * sinPitch + z * cosPitch;
      const perspective = node.perspective = 660 / (660 - node.depth);
      node.px = width / 2 + x * scale * perspective;
      node.py = height / 2 + y * scale * perspective;
      node.point.setAttribute('transform', `translate(${node.px} ${node.py}) scale(${perspective})`);
      const filtered = filter !== 'all' && node.kind !== filter &&
        !edges.some(({ from, to }) => (node === from && to.kind === filter) || (node === to && from.kind === filter));
      node.point.classList.toggle('is-filtered', filtered);
    });

    // Larger depth is closer to the viewer (it also makes perspective larger).
    // SVG paints later siblings on top and sends pointer events to them first.
    const backToFront = [...nodes].sort((a, b) => a.depth - b.depth || a.id.localeCompare(b.id));
    const order = backToFront.map(node => node.id).join('|');
    if (order !== depthOrder) {
      const layers = document.createDocumentFragment();
      backToFront.forEach(({ point }) => layers.append(point));
      pointLayer.append(layers);
      depthOrder = order;
    }
    // An explicit selection takes priority over the automatic center focus.
    // Among points overlapping the central area, prioritize the one in front.
    const centerDistance = (node: (typeof nodes)[number]) =>
      (node.px - width / 2) ** 2 + (node.py - height / 2) ** 2;
    const inFront = backToFront.filter(node => node.depth > 0 &&
      !node.point.classList.contains('is-filtered'));
    const radius = Math.min(34, Math.max(18, 30 * scale));
    const centered = inFront.findLast(node => centerDistance(node) <= radius ** 2);
    const focal = selection ?? centered ?? inFront.reduce<(typeof nodes)[number] | undefined>((best, node) =>
      !best || centerDistance(node) <= centerDistance(best) ? node : best, undefined);

    // Reserve the focal label first, then its neighbors, then nearer labels.
    // Depth affects brightness only; it never hides a star or its name by itself.
    const labelBoxes: {left: number; right: number; top: number; bottom: number}[] = [];
    const labelOrder = backToFront.slice().reverse().sort((a, b) =>
      Number(related.has(b.id)) - Number(related.has(a.id)));
    if (focal) labelOrder.unshift(...labelOrder.splice(labelOrder.indexOf(focal), 1));
    for (const node of labelOrder) {
      const focused = node === focal;
      node.point.classList.toggle('is-active', focused);
      const depthRatio = Math.max(-1, Math.min(1, node.depth / 174));
      const opacity = depthRatio < 0 ? .84 + depthRatio * .25 : .84 + depthRatio * .12;
      node.point.style.opacity = focused ? '1' : String(
        !selection ? opacity : related.has(node.id) ? Math.max(.88, opacity) : opacity * .53,
      );
      const halo = node.point.querySelector<SVGCircleElement>('.skill-halo');
      if (halo) halo.style.display = focused ? '' : 'none';

      const half = (node.caption.textContent?.length ?? 0) * 3.25 * node.perspective;
      const baseline = node.py + (node.kind === 'project' ? 23 : 19) * node.perspective;
      const box = { left: node.px - half, right: node.px + half, top: baseline - 14, bottom: baseline + 4 };
      const overlaps = labelBoxes.some(other => box.left < other.right && box.right > other.left &&
        box.top < other.bottom && box.bottom > other.top);
      const show = !node.point.classList.contains('is-filtered') && !overlaps;
      node.caption.classList.toggle('skill-label-muted', !show);
      if (show) labelBoxes.push(box);
    }

    edges.forEach(({ from, to, line }) => {
      line.setAttribute('x1', String(from.px));
      line.setAttribute('x2', String(to.px));
      line.setAttribute('y1', String(from.py));
      line.setAttribute('y2', String(to.py));
      const linked = from === selection || to === selection;
      line.classList.toggle('is-active', linked);
      line.style.opacity = selection && !linked ? '.3' : '';
      line.classList.toggle('is-filtered', filter !== 'all' && from.kind !== filter && to.kind !== filter);
    });
  }

  function render() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function select(id: string) {
    const node = byId.get(id);
    if (node && filter !== 'all') setFilter('all');
    selected = id;
    choice!.value = id;
    detail!.hidden = !node;
    if (node) {
      title!.textContent = node.label;
      subtitle!.textContent = node.skills ? 'Tecnologías y repositorio' : node.links.length ? `${node.subtitle} · Presente en estos proyectos` : node.subtitle;
      const tags = (node.skills ?? []).flatMap(skillId => byId.get(skillId) ?? []).map(skill => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = skill.label;
        button.addEventListener('click', () => {
          select(skill.id);
          choice!.focus();
        });
        item.append(button);
        return item;
      });
      const links = node.links.map(({ href, label }) => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = href;
        link.textContent = label;
        item.append(link);
        return item;
      });
      list!.replaceChildren(...tags, ...links);
    }
    render();
  }

  const filters = root.querySelectorAll<HTMLButtonElement>('[data-skill-filter]');
  function setFilter(kind: string) {
    filter = kind;
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.skillFilter === kind)));
    if (selected) select('');
    else render();
  }
  filters.forEach(button => button.addEventListener('click', () => setFilter(button.dataset.skillFilter ?? 'all')));
  choice.addEventListener('change', () => select(choice.value));

  function act(action: string) {
    switch (action) {
      case 'left': yaw -= .23; break;
      case 'right': yaw += .23; break;
      case 'up': pitch -= .2; break;
      case 'down': pitch += .2; break;
      case 'in': zoom = Math.min(1.55, zoom + .16); break;
      case 'out': zoom = Math.max(.7, zoom - .16); break;
      case 'reset':
        ({ yaw, pitch, zoom } = initial);
        if (selected) select('');
        break;
    }
    render();
  }
  root.querySelectorAll<HTMLButtonElement>('[data-skill-action]').forEach(button =>
    button.addEventListener('click', () => act(button.dataset.skillAction ?? '')));
  const keyActions: Record<string, string> = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '+': 'in', '=': 'in', '-': 'out', Home: 'reset',
  };
  stage.addEventListener('keydown', event => {
    if (!Object.hasOwn(keyActions, event.key)) return;
    event.preventDefault();
    act(keyActions[event.key]);
  });

  function nodeAt(event: PointerEvent) {
    const bounds = stage!.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    let front: (typeof nodes)[number] | undefined;
    for (const node of nodes) {
      if (node.point.classList.contains('is-filtered')) continue;
      const radius = (node.kind === 'project' ? 22 : 17) * node.perspective;
      if ((node.px - x) ** 2 + (node.py - y) ** 2 > radius ** 2) continue;
      if (!front || node.depth > front.depth || (node.depth === front.depth && node.id.localeCompare(front.id) > 0)) front = node;
    }
    return front?.id ?? '';
  }
  let drag: { pointer: number; startX: number; startY: number; yaw: number; pitch: number; id: string; moved: boolean } | undefined;
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, yaw, pitch, id: nodeAt(event), moved: false };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.pointer === event.pointerId) {
      const x = event.clientX - drag.startX;
      const y = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(x, y) < 5) return;
      drag.moved = true;
      yaw = drag.yaw + x * .009;
      pitch = drag.pitch + y * .009;
      stage.dataset.dragging = '';
    } else return;
    render();
  });
  stage.addEventListener('pointerup', event => {
    if (drag?.pointer === event.pointerId && !drag.moved) {
      select(drag.id);
    }
  });
  stage.addEventListener('lostpointercapture', () => {
    drag = undefined;
    delete stage.dataset.dragging;
  });

  root.hidden = false;
  root.parentElement?.querySelector('details')?.removeAttribute('open');
  new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    render();
  }).observe(stage);
}
