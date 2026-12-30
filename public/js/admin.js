/* Admin Panel helper: Sidebar, WYSIWYG Rich Text Editor, Image Upload & Auto-Translate (CSP-compliant) */
(function () {
  'use strict';

  // 1. Mobile Sidebar Drawer Toggle
  var toggleBtn = document.querySelector('[data-sidebar-toggle]');
  var closeEls = document.querySelectorAll('[data-sidebar-close]');

  function setSidebarOpen(isOpen) {
    document.body.classList.toggle('sidebar-open', isOpen);
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    }
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      var open = document.body.classList.contains('sidebar-open');
      setSidebarOpen(!open);
    });
  }

  closeEls.forEach(function (el) {
    el.addEventListener('click', function () {
      setSidebarOpen(false);
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && document.body.classList.contains('sidebar-open')) {
      setSidebarOpen(false);
      if (toggleBtn) toggleBtn.focus();
    }
  });

  // 2. Konfirmasi sebelum submit form destruktif / reset
  document.addEventListener('submit', function (event) {
    var form = event.target.closest('form[data-confirm]');
    if (!form) return;
    var msg = form.getAttribute('data-confirm') || 'Lanjutkan tindakan ini?';
    if (!window.confirm(msg)) {
      event.preventDefault();
    }
  });

  // 3. Sinkronisasi color picker <-> input hex di halaman Pengaturan Web
  document.querySelectorAll('[data-color-picker]').forEach(function (picker) {
    var targetId = picker.getAttribute('data-color-picker');
    var hexInput = document.getElementById(targetId);
    if (!hexInput) return;

    picker.addEventListener('input', function () {
      hexInput.value = picker.value.toUpperCase();
    });

    hexInput.addEventListener('input', function () {
      var val = hexInput.value.trim();
      if (/^#[0-9a-fA-F]{6}$/.test(val)) {
        picker.value = val;
      }
    });
  });

  // 4. Pratinjau langsung URL Gambar
  document.querySelectorAll('[data-preview-target]').forEach(function (input) {
    var img = document.getElementById(input.getAttribute('data-preview-target'));
    if (!img) return;
    input.addEventListener('change', function () {
      var val = input.value.trim();
      if (val && (val.startsWith('/') || /^https?:\/\//i.test(val))) {
        img.src = val;
      }
    });
  });

  // Helper Upload Gambar ke /admin/api/upload-image (JWT + CSRF + Magic Bytes)
  function uploadImageFile(file, csrfToken) {
    if (!file) return Promise.reject(new Error('Pilih file gambar terlebih dahulu.'));
    var allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowed.indexOf(file.type) === -1) {
      return Promise.reject(new Error('Format gambar harus JPG, PNG, WebP, atau GIF.'));
    }
    if (file.size > 5 * 1024 * 1024) {
      return Promise.reject(new Error('Ukuran gambar maksimal 5 MB.'));
    }

    return fetch('/admin/api/upload-image', {
      method: 'POST',
      headers: {
        'Content-Type': file.type,
        'x-csrf-token': csrfToken,
      },
      credentials: 'same-origin',
      body: file,
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          throw new Error((data && data.error) || 'Gagal mengunggah gambar.');
        }
        return data.url;
      });
    });
  }

  // 5. Tombol Upload Inline (contoh: Cover Berita)
  document.querySelectorAll('[data-upload-target]').forEach(function (btn) {
    var form = btn.closest('form');
    var csrfInput = form && form.querySelector('input[name="_csrf"]');
    var targetInput = document.getElementById(btn.getAttribute('data-upload-target'));
    var previewImg = document.getElementById(btn.getAttribute('data-upload-preview') || '');
    if (!csrfInput || !targetInput) return;

    var hiddenFile = document.createElement('input');
    hiddenFile.type = 'file';
    hiddenFile.accept = 'image/jpeg,image/png,image/webp,image/gif';
    hiddenFile.className = 'visually-hidden';
    btn.parentNode.appendChild(hiddenFile);

    btn.addEventListener('click', function () {
      hiddenFile.click();
    });

    hiddenFile.addEventListener('change', function () {
      var file = hiddenFile.files && hiddenFile.files[0];
      if (!file) return;
      var origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Mengunggah...';

      uploadImageFile(file, csrfInput.value)
        .then(function (url) {
          targetInput.value = url;
          if (previewImg) previewImg.src = url;
        })
        .catch(function (err) {
          window.alert(err.message || 'Gagal mengunggah cover.');
        })
        .finally(function () {
          btn.disabled = false;
          btn.textContent = origText;
          hiddenFile.value = '';
        });
    });
  });

  // 6. WYSIWYG Visual Rich Text Editor (tanpa kode HTML, format teks & sisipkan gambar)
  function escapeAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function sanitizeEditorUrl(raw) {
    var val = String(raw || '').trim();
    if (!val) return '';
    if (val.startsWith('/') && !val.startsWith('//')) return val;
    try {
      var u = new URL(val);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    } catch (_) {
      return '';
    }
    return '';
  }

  function cleanPastedInlineStyles(root) {
    root.querySelectorAll('[style]').forEach(function (el) {
      el.removeAttribute('style');
    });
    root.querySelectorAll('script, iframe, style, object, embed').forEach(function (el) {
      el.remove();
    });
  }

  function initRichTextEditors() {
    var textareas = document.querySelectorAll('textarea[data-richtext="true"]');
    textareas.forEach(function (textarea) {
      var form = textarea.closest('form');
      var csrfInput = form && form.querySelector('input[name="_csrf"]');
      var wasRequired = textarea.hasAttribute('required');
      if (wasRequired) {
        textarea.removeAttribute('required');
      }

      var wrapper = document.createElement('div');
      wrapper.className = 'rte-wrap';

      var toolbar = document.createElement('div');
      toolbar.className = 'rte-toolbar';
      toolbar.setAttribute('role', 'toolbar');
      toolbar.setAttribute('aria-label', 'Pengelolaan teks dan sisipkan gambar');

      var editor = document.createElement('div');
      editor.className = 'rte-editor';
      editor.contentEditable = 'true';
      editor.setAttribute('data-placeholder', textarea.getAttribute('data-placeholder') || '');
      editor.innerHTML = textarea.value.trim() ? textarea.value : '<p><br></p>';

      var savedRange = null;

      function saveSelection() {
        var sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          var range = sel.getRangeAt(0);
          if (editor.contains(range.commonAncestorContainer)) {
            savedRange = range.cloneRange();
          }
        }
      }

      function restoreSelection() {
        editor.focus();
        if (savedRange) {
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(savedRange);
        }
      }

      function syncToTextarea() {
        cleanPastedInlineStyles(editor);
        var textOnly = (editor.textContent || '').trim();
        var hasImg = editor.querySelector('img') !== null;
        textarea.value = textOnly || hasImg ? editor.innerHTML.trim() : '';
      }

      function makeToolBtn(label, title, onClick, extraClass) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'rte-btn' + (extraClass ? ' ' + extraClass : '');
        b.title = title;
        b.setAttribute('aria-label', title);
        b.textContent = label;
        b.addEventListener('mousedown', function (e) {
          e.preventDefault(); // jaga posisi kursor di editor
        });
        b.addEventListener('click', onClick);
        return b;
      }

      function makeSep() {
        var s = document.createElement('span');
        s.className = 'rte-sep';
        s.setAttribute('aria-hidden', 'true');
        return s;
      }

      function runCmd(cmd, value) {
        editor.focus();
        document.execCommand(cmd, false, value || null);
        syncToTextarea();
      }

      // Grup 1: Paragraf & Heading
      toolbar.appendChild(makeToolBtn('P', 'Paragraf Normal', function () { runCmd('formatBlock', 'P'); }));
      toolbar.appendChild(makeToolBtn('H2', 'Judul Bagian (H2)', function () { runCmd('formatBlock', 'H2'); }));
      toolbar.appendChild(makeToolBtn('H3', 'Subjudul (H3)', function () { runCmd('formatBlock', 'H3'); }));
      toolbar.appendChild(makeSep());

      // Grup 2: Gaya Teks
      toolbar.appendChild(makeToolBtn('B', 'Tebal (Bold)', function () { runCmd('bold'); }, 'rte-bold'));
      toolbar.appendChild(makeToolBtn('I', 'Miring (Italic)', function () { runCmd('italic'); }, 'rte-italic'));
      toolbar.appendChild(makeToolBtn('U', 'Garis Bawah (Underline)', function () { runCmd('underline'); }, 'rte-underline'));
      toolbar.appendChild(makeSep());

      // Grup 3: Daftar & Kutipan
      toolbar.appendChild(makeToolBtn('• Daftar', 'Daftar Poin', function () { runCmd('insertUnorderedList'); }));
      toolbar.appendChild(makeToolBtn('1. Daftar', 'Daftar Bernomor', function () { runCmd('insertOrderedList'); }));
      toolbar.appendChild(makeToolBtn('❝ Kutipan', 'Blok Kutipan', function () { runCmd('formatBlock', 'BLOCKQUOTE'); }));
      toolbar.appendChild(makeSep());

      // Grup 4: Tautan & Sisipkan Gambar
      toolbar.appendChild(
        makeToolBtn('Tautan', 'Sisipkan Tautan (Link)', function () {
          saveSelection();
          var url = window.prompt('Masukkan alamat URL (contoh: https://digital.dompetdhuafa.org):', 'https://');
          if (!url) return;
          var safe = sanitizeEditorUrl(url);
          if (!safe) {
            window.alert('URL tidak valid. Gunakan awalan https:// atau /.');
            return;
          }
          restoreSelection();
          runCmd('createLink', safe);
        })
      );

      // Panel Sisipkan Gambar inline (Upload dari komputer atau URL + Alt + Caption)
      var imgPanel = document.createElement('div');
      imgPanel.className = 'rte-img-panel';
      imgPanel.hidden = true;

      imgPanel.innerHTML =
        '<div class="rte-img-panel-head">' +
          '<strong>Sisipkan Gambar ke Dalam Berita</strong>' +
          '<button type="button" class="rte-img-close" aria-label="Tutup">&times;</button>' +
        '</div>' +
        '<div class="rte-img-grid">' +
          '<div class="form-group">' +
            '<label>Upload Gambar dari Komputer (JPG/PNG/WebP/GIF, maks 5MB)</label>' +
            '<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" data-rte-file>' +
          '</div>' +
          '<div class="form-group">' +
            '<label>Atau Masukkan URL Gambar</label>' +
            '<input type="text" placeholder="/images/photo-dapur-umum.webp atau https://..." data-rte-url>' +
          '</div>' +
          '<div class="form-group">' +
            '<label>Deskripsi Gambar / Alt Text (disarankan untuk SEO)</label>' +
            '<input type="text" placeholder="Contoh: Relawan membagikan makanan hangat di Gaza" data-rte-alt>' +
          '</div>' +
          '<div class="form-group">' +
            '<label>Keterangan Gambar / Caption (opsional)</label>' +
            '<input type="text" placeholder="Keterangan singkat di bawah gambar" data-rte-caption>' +
          '</div>' +
        '</div>' +
        '<div class="rte-img-actions">' +
          '<button type="button" class="btn-admin btn-admin-primary" data-rte-insert>Sisipkan Gambar</button>' +
          '<button type="button" class="btn-admin btn-admin-outline" data-rte-cancel>Batal</button>' +
          '<span class="rte-img-status" data-rte-status></span>' +
        '</div>';

      var imgBtn = makeToolBtn(
        '+ Gambar',
        'Upload atau Sisipkan Gambar ke Artikel',
        function () {
          saveSelection();
          imgPanel.hidden = !imgPanel.hidden;
        },
        'rte-btn-accent'
      );
      toolbar.appendChild(imgBtn);
      toolbar.appendChild(makeSep());

      // Grup 5: Bersihkan Format & Undo/Redo
      toolbar.appendChild(makeToolBtn('Tx', 'Hapus Format Teks', function () { runCmd('removeFormat'); }));
      toolbar.appendChild(makeToolBtn('↶', 'Undo', function () { runCmd('undo'); }));
      toolbar.appendChild(makeToolBtn('↷', 'Redo', function () { runCmd('redo'); }));

      function closeImgPanel() {
        imgPanel.hidden = true;
        var f = imgPanel.querySelector('[data-rte-file]');
        var u = imgPanel.querySelector('[data-rte-url]');
        var a = imgPanel.querySelector('[data-rte-alt]');
        var c = imgPanel.querySelector('[data-rte-caption]');
        var s = imgPanel.querySelector('[data-rte-status]');
        if (f) f.value = '';
        if (u) u.value = '';
        if (a) a.value = '';
        if (c) c.value = '';
        if (s) s.textContent = '';
      }

      function insertFigureIntoEditor(imgUrl, altText, captionText) {
        restoreSelection();
        var cleanAlt = altText || 'Dokumentasi berita Program Palestina';
        var figHtml =
          '<figure class="article-inline-figure">' +
            '<img src="' + escapeAttr(imgUrl) + '" alt="' + escapeAttr(cleanAlt) + '" loading="lazy" decoding="async">' +
            (captionText ? '<figcaption>' + escapeAttr(captionText) + '</figcaption>' : '') +
          '</figure><p><br></p>';
        document.execCommand('insertHTML', false, figHtml);
        syncToTextarea();
      }

      imgPanel.querySelector('.rte-img-close').addEventListener('click', closeImgPanel);
      imgPanel.querySelector('[data-rte-cancel]').addEventListener('click', closeImgPanel);

      imgPanel.querySelector('[data-rte-insert]').addEventListener('click', function () {
        var fileEl = imgPanel.querySelector('[data-rte-file]');
        var urlEl = imgPanel.querySelector('[data-rte-url]');
        var altEl = imgPanel.querySelector('[data-rte-alt]');
        var capEl = imgPanel.querySelector('[data-rte-caption]');
        var statusEl = imgPanel.querySelector('[data-rte-status]');
        var insertBtn = imgPanel.querySelector('[data-rte-insert]');

        var file = fileEl.files && fileEl.files[0];
        var manualUrl = sanitizeEditorUrl(urlEl.value);
        var altText = altEl.value.trim();
        var captionText = capEl.value.trim();

        if (!file && !manualUrl) {
          statusEl.textContent = 'Pilih file gambar untuk diunggah atau isi URL gambar yang valid.';
          return;
        }

        if (file) {
          if (!csrfInput) return;
          insertBtn.disabled = true;
          statusEl.textContent = 'Mengunggah gambar...';
          uploadImageFile(file, csrfInput.value)
            .then(function (uploadedUrl) {
              insertFigureIntoEditor(uploadedUrl, altText, captionText);
              closeImgPanel();
            })
            .catch(function (err) {
              statusEl.textContent = err.message || 'Upload gagal.';
            })
            .finally(function () {
              insertBtn.disabled = false;
            });
        } else {
          insertFigureIntoEditor(manualUrl, altText, captionText);
          closeImgPanel();
        }
      });

      // Dukungan paste gambar langsung (Ctrl+V screenshot) ke editor
      editor.addEventListener('paste', function (e) {
        var items = e.clipboardData && e.clipboardData.items;
        if (items && csrfInput) {
          for (var i = 0; i < items.length; i++) {
            if (items[i].type && items[i].type.indexOf('image/') === 0) {
              var pastedFile = items[i].getAsFile();
              if (pastedFile) {
                e.preventDefault();
                saveSelection();
                uploadImageFile(pastedFile, csrfInput.value)
                  .then(function (uploadedUrl) {
                    insertFigureIntoEditor(uploadedUrl, 'Gambar dokumentasi berita', '');
                  })
                  .catch(function (err) {
                    window.alert(err.message || 'Gagal mengunggah gambar tempelan.');
                  });
                return;
              }
            }
          }
        }
        setTimeout(syncToTextarea, 0);
      });

      editor.addEventListener('input', syncToTextarea);
      editor.addEventListener('keyup', saveSelection);
      editor.addEventListener('mouseup', saveSelection);
      editor.addEventListener('blur', syncToTextarea);

      // Sinkronkan balik ketika Auto-Translate memperbarui nilai textarea
      textarea.addEventListener('richtext:sync', function () {
        editor.innerHTML = textarea.value.trim() ? textarea.value : '<p><br></p>';
        editor.classList.add('is-translated');
        setTimeout(function () {
          editor.classList.remove('is-translated');
        }, 1200);
      });

      if (form) {
        form.addEventListener('submit', function (e) {
          syncToTextarea();
          if (wasRequired && !textarea.value.trim()) {
            e.preventDefault();
            window.alert('Isi artikel (Bahasa Indonesia) wajib diisi.');
            editor.focus();
          }
        });
      }

      wrapper.appendChild(toolbar);
      wrapper.appendChild(imgPanel);
      wrapper.appendChild(editor);

      textarea.classList.add('rte-source-hidden');
      textarea.parentNode.insertBefore(wrapper, textarea);
    });
  }

  // 7. Auto-Translate (ID <-> EN) otomatis pada seluruh pasangan input bilingual di Panel Admin
  function callTranslateApi(csrfToken, payload) {
    return fetch('/admin/api/translate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': csrfToken,
      },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          throw new Error((data && data.error) || 'Gagal menerjemahkan teks.');
        }
        return data;
      });
    });
  }

  function flashField(el) {
    if (el.getAttribute('data-richtext') === 'true') {
      el.dispatchEvent(new CustomEvent('richtext:sync'));
      return;
    }
    el.classList.add('is-translated');
    setTimeout(function () {
      el.classList.remove('is-translated');
    }, 1200);
  }

  function initBilingualAutoTranslate() {
    var forms = document.querySelectorAll('form');
    forms.forEach(function (form) {
      var csrfInput = form.querySelector('input[name="_csrf"]');
      if (!csrfInput) return;

      var pairs = [];
      var rows = form.querySelectorAll('.form-row');

      rows.forEach(function (row) {
        var groups = row.querySelectorAll(':scope > .form-group');
        if (groups.length !== 2) return;

        var leftField = groups[0].querySelector('input[id], textarea[id]');
        var rightField = groups[1].querySelector('input[id], textarea[id]');
        if (!leftField || !rightField) return;
        if (rightField.id !== leftField.id + '_en') return;

        var isHtml = leftField.id === 'content' || leftField.getAttribute('data-richtext') === 'true';
        pairs.push({
          key: leftField.id,
          idEl: leftField,
          enEl: rightField,
          isHtml: isHtml,
        });

        row.classList.add('has-translate');

        var mid = document.createElement('div');
        mid.className = 'translate-mid';

        var btnToEn = document.createElement('button');
        btnToEn.type = 'button';
        btnToEn.className = 'btn-translate';
        btnToEn.title = 'Auto Translate Indonesia ke English';
        btnToEn.textContent = 'ID → EN';

        var btnToId = document.createElement('button');
        btnToId.type = 'button';
        btnToId.className = 'btn-translate btn-translate-rev';
        btnToId.title = 'Auto Translate English ke Indonesia';
        btnToId.textContent = 'EN → ID';

        function handleSingle(source, target, srcEl, dstEl, triggerBtn, idleLabel) {
          var text = srcEl.value.trim();
          if (!text) {
            srcEl.focus();
            return;
          }
          triggerBtn.disabled = true;
          btnToEn.disabled = true;
          btnToId.disabled = true;
          triggerBtn.textContent = '...';

          callTranslateApi(csrfInput.value, {
            source: source,
            target: target,
            text: text,
            isHtml: isHtml,
          })
            .then(function (data) {
              dstEl.value = data.translated || '';
              flashField(dstEl);
            })
            .catch(function (err) {
              window.alert(err.message || 'Gagal menerjemahkan teks.');
            })
            .finally(function () {
              triggerBtn.textContent = idleLabel;
              btnToEn.disabled = false;
              btnToId.disabled = false;
            });
        }

        btnToEn.addEventListener('click', function () {
          handleSingle('id', 'en', leftField, rightField, btnToEn, 'ID → EN');
        });

        btnToId.addEventListener('click', function () {
          handleSingle('en', 'id', rightField, leftField, btnToId, 'EN → ID');
        });

        mid.appendChild(btnToEn);
        mid.appendChild(btnToId);
        row.insertBefore(mid, groups[1]);
      });

      if (!pairs.length) return;

      var toolbar = document.createElement('div');
      toolbar.className = 'translate-toolbar';

      var info = document.createElement('div');
      info.className = 'translate-toolbar-info';
      info.innerHTML =
        '<strong>Auto Translate Bilingual (ID &harr; EN)</strong>' +
        '<span>Klik tombol <code>ID &rarr; EN</code> di antara kolom, atau terjemahkan semua sekaligus.</span>';

      var controls = document.createElement('div');
      controls.className = 'translate-toolbar-actions';

      var overwriteLabel = document.createElement('label');
      overwriteLabel.className = 'translate-overwrite-check';
      var overwriteBox = document.createElement('input');
      overwriteBox.type = 'checkbox';
      overwriteLabel.appendChild(overwriteBox);
      overwriteLabel.appendChild(document.createTextNode(' Timpa kolom EN yang sudah terisi'));

      var batchBtn = document.createElement('button');
      batchBtn.type = 'button';
      batchBtn.className = 'btn-admin btn-admin-primary';
      batchBtn.textContent = 'Auto Translate Semua (ID → EN)';

      var statusSpan = document.createElement('span');
      statusSpan.className = 'translate-status';
      statusSpan.setAttribute('role', 'status');

      batchBtn.addEventListener('click', function () {
        var overwrite = overwriteBox.checked;
        var targets = pairs.filter(function (p) {
          var hasSrc = p.idEl.value.trim() !== '';
          var dstEmpty = p.enEl.value.trim() === '';
          return hasSrc && (overwrite || dstEmpty);
        });

        if (!targets.length) {
          statusSpan.textContent =
            'Semua kolom EN sudah terisi. Centang "Timpa kolom EN" jika ingin menerjemahkan ulang.';
          statusSpan.className = 'translate-status is-info';
          return;
        }

        batchBtn.disabled = true;
        batchBtn.textContent = 'Menerjemahkan ' + targets.length + ' kolom...';
        statusSpan.textContent = '';

        callTranslateApi(csrfInput.value, {
          source: 'id',
          target: 'en',
          items: targets.map(function (p) {
            return {
              key: p.key,
              text: p.idEl.value.trim(),
              isHtml: p.isHtml,
            };
          }),
        })
          .then(function (data) {
            var count = 0;
            targets.forEach(function (p) {
              if (data.translations && typeof data.translations[p.key] === 'string') {
                p.enEl.value = data.translations[p.key];
                flashField(p.enEl);
                count++;
              }
            });
            statusSpan.textContent =
              'Berhasil menerjemahkan ' + count + ' kolom ke English. Periksa lalu klik Simpan.';
            statusSpan.className = 'translate-status is-ok';
          })
          .catch(function (err) {
            statusSpan.textContent = err.message || 'Gagal menjalankan auto translate.';
            statusSpan.className = 'translate-status is-err';
          })
          .finally(function () {
            batchBtn.disabled = false;
            batchBtn.textContent = 'Auto Translate Semua (ID → EN)';
          });
      });

      controls.appendChild(overwriteLabel);
      controls.appendChild(batchBtn);
      toolbar.appendChild(info);
      toolbar.appendChild(controls);
      toolbar.appendChild(statusSpan);

      form.insertBefore(toolbar, form.firstChild);
    });
  }

  // 8. Live Google SERP Preview & Penghitung Karakter SEO pada Form Berita
  function slugifyClient(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 160);
  }

  function initSerpPreview() {
    var box = document.querySelector('[data-serp-box]');
    if (!box) return;

    var siteUrl = box.getAttribute('data-site-url') || '';
    var siteName = box.getAttribute('data-site-name') || '';
    var sep = box.getAttribute('data-sep') || '|';

    var fields = {
      slug: document.getElementById('slug'),
      title: document.getElementById('title'),
      title_en: document.getElementById('title_en'),
      excerpt: document.getElementById('excerpt'),
      excerpt_en: document.getElementById('excerpt_en'),
      seo_title: document.getElementById('seo_title'),
      seo_title_en: document.getElementById('seo_title_en'),
      seo_description: document.getElementById('seo_description'),
      seo_description_en: document.getElementById('seo_description_en'),
    };

    var counters = document.querySelectorAll('[data-counter-for]');

    function updateSerp() {
      var slugVal =
        (fields.slug && fields.slug.value.trim()) ||
        slugifyClient(fields.title && fields.title.value) ||
        'judul-berita-anda';

      var rawTitleId =
        (fields.seo_title && fields.seo_title.value.trim()) ||
        (fields.title && fields.title.value.trim()) ||
        'Judul Berita Anda';
      var rawTitleEn =
        (fields.seo_title_en && fields.seo_title_en.value.trim()) ||
        (fields.title_en && fields.title_en.value.trim()) ||
        rawTitleId;

      var rawDescId =
        (fields.seo_description && fields.seo_description.value.trim()) ||
        (fields.excerpt && fields.excerpt.value.trim()) ||
        'Ringkasan artikel akan tampil di sini pada hasil pencarian Google.';
      var rawDescEn =
        (fields.seo_description_en && fields.seo_description_en.value.trim()) ||
        (fields.excerpt_en && fields.excerpt_en.value.trim()) ||
        rawDescId;

      var elUrlId = box.querySelector('[data-serp-url-id]');
      var elUrlEn = box.querySelector('[data-serp-url-en]');
      var elTitleId = box.querySelector('[data-serp-title-id]');
      var elTitleEn = box.querySelector('[data-serp-title-en]');
      var elDescId = box.querySelector('[data-serp-desc-id]');
      var elDescEn = box.querySelector('[data-serp-desc-en]');

      if (elUrlId) elUrlId.textContent = siteUrl + '/berita/' + slugVal;
      if (elUrlEn) elUrlEn.textContent = siteUrl + '/en/news/' + slugVal;
      if (elTitleId) elTitleId.textContent = (rawTitleId + ' ' + sep + ' ' + siteName).slice(0, 72);
      if (elTitleEn) elTitleEn.textContent = (rawTitleEn + ' ' + sep + ' ' + siteName).slice(0, 72);
      if (elDescId) elDescId.textContent = rawDescId.slice(0, 165);
      if (elDescEn) elDescEn.textContent = rawDescEn.slice(0, 165);

      counters.forEach(function (badge) {
        var primary = document.getElementById(badge.getAttribute('data-counter-for'));
        var fallback = document.getElementById(badge.getAttribute('data-fallback-for') || '');
        var min = Number(badge.getAttribute('data-min') || 0);
        var max = Number(badge.getAttribute('data-max') || 160);
        var txt = (primary && primary.value.trim()) || (fallback && fallback.value.trim()) || '';
        var len = txt.length;
        badge.textContent = len + ' / ' + max + ' kar';
        badge.className = 'seo-counter';
        if (len === 0) {
          badge.classList.add('seo-counter-muted');
        } else if (len >= min && len <= max) {
          badge.classList.add('seo-counter-good');
        } else if (len > max + 15) {
          badge.classList.add('seo-counter-bad');
        } else {
          badge.classList.add('seo-counter-warn');
        }
      });
    }

    Object.keys(fields).forEach(function (k) {
      if (fields[k]) {
        fields[k].addEventListener('input', updateSerp);
        fields[k].addEventListener('change', updateSerp);
      }
    });

    // Perbarui SERP juga setelah tombol Auto-Translate selesai mengisi kolom EN
    document.addEventListener('click', function (ev) {
      if (ev.target.closest('.btn-translate, .translate-toolbar button')) {
        setTimeout(updateSerp, 900);
        setTimeout(updateSerp, 2200);
      }
    });

    updateSerp();
  }

  initRichTextEditors();
  initBilingualAutoTranslate();
  initSerpPreview();
})();
