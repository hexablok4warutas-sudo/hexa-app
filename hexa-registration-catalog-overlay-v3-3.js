
/* HEXA — HEXCatalog Bridge for Backlog Registration
   V3.4 — Multi Model Catalog
   CAT 395, PC1250-11, PC1250-8, PC500,
   SANY SY500H, D375, D85
*/

(()=>{
'use strict';

const TARGET_ORIGIN = location.origin;

const CATALOGS = [
  {
    label: 'CAT 395',
    url: 'cat395-catalog.html',
    match: /\b(CAT\s*395|395)\b/i
  },
  {
    label: 'Komatsu PC1250-11',
    url: 'pc1250-11-catalog.html',
    match: /PC\s*1250[-\s]*(11|11R)\b/i
  },
  {
    label: 'Komatsu PC1250-8',
    url: 'pc1250-8-catalog.html',
    match: /PC\s*1250[-\s]*(8|8R)\b/i
  },
  {
    label: 'Komatsu PC500LC-10R',
    url: 'pc500-catalog.html',
    match: /PC\s*500/i
  },
  {
    label: 'SANY SY500H',
    url: 'sany-sy500h-catalog.html',
    match: /SY\s*500H\b/i
  },
  {
    label: 'Komatsu D375A-6R',
    url: 'd375-catalog.html',
    match: /D375/i
  },
  {
    label: 'Komatsu D85ESS-2',
    url: 'd85-catalog.html',
    match: /D85/i
  }
];

function suggestedCatalog(card) {
  const unit = card.querySelector('.brf-unit-select');

  const text = [
    unit?.value,
    unit?.selectedOptions?.[0]?.textContent,
    card.dataset.model,
    card.dataset.unitModel
  ].filter(Boolean).join(' ');

  return CATALOGS.find(c => c.match.test(text)) || null;
}

const itemContainer =
  document.getElementById('brfItemsContainer');

if (!itemContainer) return;

function token() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);

  return Array.from(
    a,
    b => b.toString(16).padStart(2, '0')
  ).join('');
}

let active = null;

function closeCatalog() {
  if (!active) return;

  const {overlay, button, overflow} = active;

  overlay.remove();

  if (button?.isConnected) {
    button.textContent = 'Browse HEXCatalog';
  }

  active = null;
  document.body.style.overflow = overflow;
}

function addBrowseButton(card) {
  const header = card.querySelector(
    '.brf-part-section .brf-subheading'
  );

  if (!header) return;

  if (header.querySelector('.brf-browse-catalog')) {
    return;
  }

  const button = document.createElement('button');

  button.type = 'button';
  button.className = 'brf-browse-catalog';
  button.textContent = 'Browse HEXCatalog';

  const add = header.querySelector(
    '.brf-add-part-button'
  );

  let actions = header.querySelector(
    '.brf-catalog-actions'
  );

  if (!actions) {
    actions = document.createElement('div');
    actions.className = 'brf-catalog-actions';
    header.appendChild(actions);
  }

  if (add) actions.appendChild(add);

  actions.appendChild(button);

  button.addEventListener('click', () => {
    if (active) {
      alert(
        'Tutup HEXCatalog yang sedang dibuka terlebih dahulu.'
      );
      return;
    }

    const t = token();

    const overlay = document.createElement('div');

    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:2147483000',
      'background:#fff',
      'display:flex',
      'flex-direction:column'
    ].join(';');

    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'HEXCatalog');

    const bar = document.createElement('div');

    bar.style.cssText = [
      'display:flex',
      'align-items:center',
      'justify-content:space-between',
      'padding:10px 16px',
      'background:#101b2c',
      'color:#fff',
      'min-height:50px',
      'gap:12px'
    ].join(';');

    const title = document.createElement('strong');
    title.textContent = 'HEXCatalog';

    const picker = document.createElement('select');

    picker.setAttribute(
      'aria-label',
      'Pilih model katalog'
    );

    picker.style.cssText = [
      'min-width:150px',
      'max-width:45vw',
      'padding:9px',
      'border-radius:8px',
      'background:#fff',
      'color:#111'
    ].join(';');

    picker.add(
      new Option('Pilih model katalog', '')
    );

    CATALOGS.forEach(c => {
      picker.add(new Option(c.label, c.url));
    });

    const cancel = document.createElement('button');

    cancel.type = 'button';
    cancel.textContent = '✕ Close Catalog';

    cancel.style.cssText = [
      'padding:9px 12px',
      'border-radius:8px',
      'border:1px solid #aaa',
      'background:#fff',
      'color:#111',
      'cursor:pointer'
    ].join(';');

    cancel.addEventListener(
      'click',
      closeCatalog
    );

    bar.append(title, picker, cancel);

    const frame = document.createElement('iframe');

    frame.title = 'HEXCatalog Parts Catalog';

    frame.style.cssText = [
      'border:0',
      'flex:1',
      'width:100%',
      'min-height:0'
    ].join(';');

    function openModel(url) {
      const model = CATALOGS.find(
        c => c.url === url
      );

      if (!model) return;

      frame.title =
        model.label + ' Parts Catalog';

      title.textContent =
        'HEXCatalog — ' + model.label;

      const query = new URLSearchParams({
        hexaReturn: 'registration',
        hexaEmbed: '1',
        hexaToken: t
      });

      frame.removeAttribute('srcdoc');

      frame.src =
        model.url + '?' + query.toString();
    }

    picker.addEventListener('change', () => {
      openModel(picker.value);
    });

    const suggested = suggestedCatalog(card);

    if (suggested) {
      picker.value = suggested.url;
      openModel(suggested.url);
    } else {
      frame.srcdoc = `
        <p style="
          font:16px Arial;
          padding:32px;
          text-align:center
        ">
          Pilih model katalog pada menu di atas.
        </p>
      `;
    }

    overlay.append(bar, frame);

    const overflow = document.body.style.overflow;

    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    active = {
      token: t,
      card,
      overlay,
      frame,
      button,
      overflow
    };

    button.textContent = 'HEXCatalog Open';
  });
}

function ensureButtons() {
  itemContainer
    .querySelectorAll('.brf-item-card')
    .forEach(addBrowseButton);
}

new MutationObserver(ensureButtons).observe(
  itemContainer,
  {
    childList: true,
    subtree: true
  }
);

ensureButtons();

function normalizePN(v) {
  return String(v || '').trim().toUpperCase();
}

function applyParts(card, parts) {
  const rows = card.querySelector(
    '.brf-parts-container'
  );

  if (!rows) return 0;

  let count = 0;

  for (const p of parts) {
    const pn = String(p.pn || '').trim();

    const name = String(
      p.description || ''
    ).trim();

    const quantity = Math.max(
      1,
      Math.min(
        9999,
        parseInt(p.needed, 10) || 1
      )
    );

    if (!pn) continue;

    const existing = [
      ...rows.querySelectorAll('.brf-part-row')
    ].find(row =>
      normalizePN(
        row.querySelector('.brf-part-no')?.value
      ) === normalizePN(pn)
    );

    if (existing) {
      const input = existing.querySelector(
        '.brf-part-qty'
      );

      if (input && confirm(
        'Part ' + pn +
        ' sudah ada. Tambahkan Qty ' +
        quantity + ' ke Qty saat ini?'
      )) {
        input.value = Math.min(
          9999,
          (parseInt(input.value, 10) || 1) +
          quantity
        );

        input.dispatchEvent(
          new Event('input', {bubbles:true})
        );
      }

      continue;
    }

    let row = [
      ...rows.querySelectorAll('.brf-part-row')
    ].find(r =>
      !r.querySelector('.brf-part-name')
        ?.value.trim() &&
      !r.querySelector('.brf-part-no')
        ?.value.trim()
    );

    if (!row) {
      addPartRow(card);
      row = rows.lastElementChild;
    }

    if (!row) continue;

    const nameInput =
      row.querySelector('.brf-part-name');

    const pnInput =
      row.querySelector('.brf-part-no');

    const qtyInput =
      row.querySelector('.brf-part-qty');

    if (!nameInput || !pnInput || !qtyInput) {
      continue;
    }

    nameInput.value = name;
    pnInput.value = pn;
    qtyInput.value = quantity;

    [nameInput, pnInput, qtyInput].forEach(input => {
      input.dispatchEvent(
        new Event('input', {bubbles:true})
      );

      input.dispatchEvent(
        new Event('change', {bubbles:true})
      );
    });

    count++;
  }

  return count;
}

window.addEventListener('message', event => {
  if (event.origin !== TARGET_ORIGIN) return;

  const data = event.data;

  if (
    !data ||
    data.type !== 'HEXA_CATALOG_SELECTED_PARTS_V1' ||
    typeof data.token !== 'string'
  ) {
    return;
  }

  const entry = active;

  if (
    !entry ||
    entry.token !== data.token ||
    event.source !== entry.frame.contentWindow
  ) {
    return;
  }

  if (!itemContainer.contains(entry.card)) {
    alert('Item registrasi asal sudah dihapus.');
    closeCatalog();
    return;
  }

  if (
    !Array.isArray(data.parts) ||
    data.parts.length > 200
  ) {
    return;
  }

  const safe = data.parts.filter(p =>
    p &&
    typeof p.pn === 'string' &&
    p.pn.length <= 100 &&
    typeof p.description === 'string' &&
    p.description.length <= 300
  );

  const added = applyParts(entry.card, safe);

  entry.frame.contentWindow.postMessage(
    {
      type: 'HEXA_CATALOG_IMPORT_ACK_V1',
      token: data.token
    },
    TARGET_ORIGIN
  );

  closeCatalog();

  alert(
    added +
    ' part baru masuk ke Part Requirement. ' +
    'Periksa Qty sebelum menyimpan registrasi.'
  );
});

})();
