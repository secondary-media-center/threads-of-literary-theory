import test from 'node:test';
import assert from 'node:assert/strict';
import { ERAS, THEORISTS, THREADS } from '../data/literaryTheoryData';
import {
  buildThreadedStrandPath,
  clampCamera,
  computeWorldLayout,
  findNodeAtWorldPoint,
  getDefaultCamera,
  getEdgeCurve,
  getRegularNodeBoxes,
  sampleCubicBezier,
  screenToWorld,
  zoomCameraAroundPoint,
} from './canvasLayout';

test('Sero vertical layout orders Plato near top, Contemporary near bottom, and centers Reality axis', () => {
  const layout = computeWorldLayout(THEORISTS, ERAS, 'sero');
  assert.equal(layout.nodes.length, 63);
  assert.equal(layout.eraMarkers.length, 7);
  assert.equal(layout.threadLaneOffsets['reality-hyperreality'], layout.width / 2);

  const plato = layout.nodeMap.get('plato')!;
  const baudrillard = layout.nodeMap.get('baudrillard')!;
  const hooks = layout.nodeMap.get('hooks')!;
  const chalmers = layout.nodeMap.get('chalmers')!;

  assert.ok(plato.y < baudrillard.y);
  assert.ok(baudrillard.y < hooks.y);
  assert.ok(hooks.y < chalmers.y);
  assert.ok(layout.height > layout.width * 2);
});

test('Regular horizontal layout sweeps left-to-right and centers Reality equator', () => {
  const layout = computeWorldLayout(THEORISTS, ERAS, 'regular');
  assert.equal(layout.nodes.length, 63);
  assert.equal(layout.threadLaneOffsets['reality-hyperreality'], layout.height / 2);

  const plato = layout.nodeMap.get('plato')!;
  const foucault = layout.nodeMap.get('foucault')!;
  const hooks = layout.nodeMap.get('hooks')!;
  const chalmers = layout.nodeMap.get('chalmers')!;

  assert.ok(plato.x < foucault.x);
  assert.ok(foucault.x < hooks.x);
  assert.ok(hooks.x < chalmers.x);
  assert.ok(layout.width > layout.height * 3);
});

test('Bezier interpolation starts at source, ends at target, and moves smoothly between', () => {
  const curve = getEdgeCurve({ x: 100, y: 200 }, { x: 400, y: 600 }, 'sero');
  const start = sampleCubicBezier(curve, 0);
  const mid = sampleCubicBezier(curve, 0.5);
  const end = sampleCubicBezier(curve, 1);

  assert.deepEqual(start, { x: 100, y: 200 });
  assert.deepEqual(end, { x: 400, y: 600 });
  assert.ok(mid.x > 100 && mid.x < 400);
  assert.ok(mid.y > 200 && mid.y < 600);
});

test('screenToWorld and hit-testing locate theorist nodes accurately', () => {
  const layout = computeWorldLayout(THEORISTS, ERAS, 'sero');
  const plato = layout.nodeMap.get('plato')!;
  const camera = { x: plato.x, y: plato.y, zoom: 1 };

  const worldCenter = screenToWorld(720, 450, 1440, 900, camera);
  assert.equal(worldCenter.x, plato.x);
  assert.equal(worldCenter.y, plato.y);

  const hit = findNodeAtWorldPoint(layout.nodes, plato.x + 8, plato.y - 6);
  assert.equal(hit?.id, 'plato');

  const miss = findNodeAtWorldPoint(layout.nodes, -9999, -9999);
  assert.equal(miss, null);
});

test('camera clamping and defaults stay within valid zoom and world bounds', () => {
  const seroLayout = computeWorldLayout(THEORISTS, ERAS, 'sero');
  const cam = getDefaultCamera(seroLayout, 1440, 900, 'plato');
  assert.ok(cam.zoom >= 0.32 && cam.zoom <= 1.65);

  const clamped = clampCamera({ x: 99999, y: -99999, zoom: 10 }, seroLayout);
  assert.equal(clamped.zoom, 1.65);
  assert.ok(clamped.x <= seroLayout.width + 220);
  assert.ok(clamped.y >= -280);
});

test('zoomCameraAroundPoint keeps the exact world point beneath the cursor stationary while zooming smoothly', () => {
  const layout = computeWorldLayout(THEORISTS, ERAS, 'sero');
  const startCam = { x: layout.width / 2, y: layout.height / 2, zoom: 0.72 };
  const viewportW = 1440;
  const viewportH = 900;
  const anchorX = 1080;
  const anchorY = 260;

  const worldBefore = screenToWorld(anchorX, anchorY, viewportW, viewportH, startCam);
  const zoomedIn = zoomCameraAroundPoint(startCam, 1.32, anchorX, anchorY, viewportW, viewportH, layout);
  const worldAfterIn = screenToWorld(anchorX, anchorY, viewportW, viewportH, zoomedIn);

  assert.ok(zoomedIn.zoom > startCam.zoom);
  assert.ok(Math.abs(worldAfterIn.x - worldBefore.x) < 0.01);
  assert.ok(Math.abs(worldAfterIn.y - worldBefore.y) < 0.01);

  const zoomedOut = zoomCameraAroundPoint(zoomedIn, 0.78, anchorX, anchorY, viewportW, viewportH, layout);
  const worldAfterOut = screenToWorld(anchorX, anchorY, viewportW, viewportH, zoomedOut);
  assert.ok(zoomedOut.zoom < zoomedIn.zoom);
  assert.ok(Math.abs(worldAfterOut.x - worldBefore.x) < 0.01);
  assert.ok(Math.abs(worldAfterOut.y - worldBefore.y) < 0.01);
});

test('central Philosophical Nucleus sanctuary remains unobstructed by theorist nodes in both display modes', () => {
  for (const mode of ['sero', 'regular'] as const) {
    const layout = computeWorldLayout(THEORISTS, ERAS, mode);
    const cx = layout.width / 2;
    const cy = layout.height / 2;
    for (const node of layout.nodes) {
      const dist = Math.hypot(node.x - cx, node.y - cy);
      assert.ok(
        dist >= 180,
        `Node ${node.id} in ${mode} mode is too close to the Philosophical Nucleus (${dist.toFixed(1)}px)`
      );
    }
  }
});

test('buildThreadedStrandPath weaves every strand through its belonging philosophers and anchors the Nucleus at canvas center', () => {
  for (const mode of ['sero', 'regular'] as const) {
    const layout = computeWorldLayout(THEORISTS, ERAS, mode);
    THREADS.forEach((thread, idx) => {
      const geom = buildThreadedStrandPath(thread.id, layout, idx);
      const expectedMembers = layout.nodes.filter((n) => n.theorist.threads.includes(thread.id));

      assert.equal(
        geom.anchors.length,
        expectedMembers.length,
        `Strand ${thread.id} in ${mode} should anchor ${expectedMembers.length} philosophers`
      );
      assert.ok(geom.pathD.startsWith('M '), `Strand ${thread.id} path should start with M`);
      assert.ok(geom.pathD.includes('C '), `Strand ${thread.id} path should contain smooth cubic Bezier segments`);

      // Verify exact philosopher coordinates are present in the SVG path
      for (const anchor of geom.anchors) {
        assert.ok(
          geom.pathD.includes(`${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)}`),
          `Strand ${thread.id} in ${mode} must pass through ${anchor.id} (${anchor.x.toFixed(1)}, ${anchor.y.toFixed(1)})`
        );
      }

      if (thread.id === 'reality-hyperreality') {
        assert.ok(
          geom.pathD.includes(`${(layout.width / 2).toFixed(1)} ${(layout.height / 2).toFixed(1)}`),
          `Central Philosophical Nucleus spine must pass through exact canvas center in ${mode}`
        );
      }
    });
  }
});

test('Regular Screen layout guarantees zero overlapping thinker names, sigils, or era headers across all 63 nodes', () => {
  const layout = computeWorldLayout(THEORISTS, ERAS, 'regular');
  const overlap = (
    a: { left: number; right: number; top: number; bottom: number },
    b: { left: number; right: number; top: number; bottom: number }
  ) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);

  for (let i = 0; i < layout.nodes.length; i++) {
    const n1 = layout.nodes[i];
    const b1 = getRegularNodeBoxes(n1);

    assert.ok(
      b1.label.top >= 130,
      `${n1.theorist.name} label top (${b1.label.top}) intrudes into top era header band`
    );
    assert.ok(
      b1.label.bottom <= layout.height - 32,
      `${n1.theorist.name} label bottom (${b1.label.bottom}) clips past canvas bottom`
    );

    for (let j = i + 1; j < layout.nodes.length; j++) {
      const n2 = layout.nodes[j];
      const b2 = getRegularNodeBoxes(n2);

      assert.equal(
        overlap(b1.label, b2.label),
        false,
        `Regular Screen labels overlap between ${n1.theorist.name} and ${n2.theorist.name}`
      );
      assert.equal(
        overlap(b1.label, b2.sigil),
        false,
        `Regular Screen label of ${n1.theorist.name} overlaps sigil of ${n2.theorist.name}`
      );
      assert.equal(
        overlap(b1.sigil, b2.label),
        false,
        `Regular Screen sigil of ${n1.theorist.name} overlaps label of ${n2.theorist.name}`
      );
      assert.equal(
        overlap(b1.sigil, b2.sigil),
        false,
        `Regular Screen sigils overlap between ${n1.theorist.name} and ${n2.theorist.name}`
      );
    }
  }
});

