const { ComparadorView, MisturadorView, DataStore } = require('../js/atelier-crm.js');

describe('ComparadorView', () => {
  let ds, view;

  beforeEach(() => {
    localStorage.clear();
    ds = new DataStore();
    view = new ComparadorView(ds, { navegar: jest.fn(), viewAtual: 'comparador' });
  });

  test('render retorna o palco de comparação e os dois envios', () => {
    const html = view.render();
    expect(html).toContain('cmp-layout');
    expect(html).toContain('cmpDropRef');
    expect(html).toContain('cmpDropPai');
    expect(html).toContain('data-cmp-modo="lado"');
    expect(html).toContain('cmp-view');
  });

  test('estado inicial não tem análise', () => {
    expect(view.analise).toBeNull();
    expect(view.modo).toBe('lado');
  });
});

describe('MisturadorView', () => {
  let ds, view;

  beforeEach(() => {
    localStorage.clear();
    ds = new DataStore();
    view = new MisturadorView(ds, { navegar: jest.fn(), viewAtual: 'misturador' });
  });

  test('render traz a paleta de pigmentos e o painel de receita', () => {
    const html = view.render();
    expect(html).toContain('mx-layout');
    expect(html).toContain('id="mxPaleta"');
    expect(html).toContain('id="mxDrop"');
    expect(html).toContain('id="mxSaida"');
  });

  test('catálogo inicia com os pigmentos embutidos', () => {
    expect(Array.isArray(view.pigmentos)).toBe(true);
    expect(view.pigmentos.length).toBeGreaterThan(30);
  });

  test('k-means devolve cores distintas para uma foto de três cores', () => {
    const data = new Uint8ClampedArray(300 * 4);
    const cores = [[201, 79, 46], [242, 211, 107], [43, 74, 122]];
    for (let i = 0; i < 300; i++) {
      const [r, g, b] = cores[Math.floor(i / 100)];
      data[i * 4] = r; data[i * 4 + 1] = g; data[i * 4 + 2] = b; data[i * 4 + 3] = 255;
    }
    const hexes = view._kmeansFoto(data, 6);
    expect(hexes.length).toBeGreaterThanOrEqual(2);
    expect(new Set(hexes).size).toBe(hexes.length);
  });
});
