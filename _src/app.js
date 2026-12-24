/* Detailed By Jarrad: menu picks, instant estimate, photo dropbox, quote form, cart,
   the message builder, and the switch that brings the studio in once the page is up.
   No dependencies. */
(function () {
  'use strict';

  var config = window.SITE_CONFIG || {};
  var root = document.documentElement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  root.classList.add('js');
  var picked = [];
  var photos = [];
  var photoLimit = config.photoLimit || 6;
  var maxSide = 1600;

  var prices = config.services || {};
  var dirts = config.dirts || [];
  var currency = config.currency || '$';

  var menuButtons = Array.prototype.slice.call(document.querySelectorAll('[data-service]'));
  var countButton = document.getElementById('quote-count');
  var quoteOpen = document.getElementById('quote-open');
  var quoteTotal = document.getElementById('quote-total');
  var chosenBox = document.getElementById('chosen');
  var form = document.getElementById('quote-form');
  var servicesField = document.getElementById('f-services');
  var vehicleField = document.getElementById('f-vehicle');
  var dirtField = document.getElementById('f-dirt');
  var messageField = document.getElementById('f-message');
  var statusLine = document.getElementById('form-status');
  var submitButton = form.querySelector('button[type="submit"]');
  var estFigure = document.getElementById('est-figure');
  var estNote = document.getElementById('est-note');
  var dropzone = document.getElementById('dropzone');
  var fileInput = document.getElementById('f-photos');
  var pickButton = document.getElementById('photo-pick');
  var photoList = document.getElementById('photos');
  var photoStatus = document.getElementById('photo-status');
  var drawer = document.getElementById('quote-list');
  var drawerItems = document.getElementById('ql-items');
  var drawerEmpty = document.getElementById('ql-empty');
  var drawerGo = document.getElementById('ql-go');
  var quoteSection = document.getElementById('quote');

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        return list[i];
      }
    }
    return null;
  }

  function nameFor(id) {
    for (var i = 0; i < menuButtons.length; i++) {
      if (menuButtons[i].getAttribute('data-service') === id) {
        return menuButtons[i].getAttribute('data-name');
      }
    }
    return id;
  }

  function selectedLabel(select) {
    var option = select.options[select.selectedIndex];
    return option ? option.text : '';
  }

  function focusMenuButton(id) {
    menuButtons.forEach(function (button) {
      if (button.getAttribute('data-service') === id) {
        button.focus();
      }
    });
  }

  function isPicked(id) {
    return picked.indexOf(id) !== -1;
  }

  function pick(id) {
    if (!isPicked(id)) {
      picked.push(id);
    }
    render();
  }

  function unpick(id) {
    picked = picked.filter(function (item) {
      return item !== id;
    });
    render();
  }

  /* Estimate. A price stays pending (null) until Jarrad sets it in data.json. */

  function money(amount) {
    return currency + Math.round(amount).toLocaleString('en-AU');
  }

  function estimate() {
    if (picked.length === 0) {
      return { kind: 'empty' };
    }
    var dirt = byId(dirts, dirtField.value);
    if (dirt && dirt.quote) {
      return { kind: 'quote' };
    }
    var size = vehicleField.value;
    var total = 0;
    var pending = false;
    picked.forEach(function (id) {
      var price = prices[id] ? prices[id][size] : null;
      if (typeof price === 'number') {
        total += price;
      } else {
        pending = true;
      }
    });
    return pending ? { kind: 'pending' } : { kind: 'price', total: total };
  }

  function estimateSummary() {
    var state = estimate();
    if (state.kind === 'price') {
      return money(state.total) + ' (estimate, final price confirmed by ' + config.owner + ')';
    }
    if (state.kind === 'quote') {
      return 'Heavy job, to be quoted from photos by ' + config.owner;
    }
    return state.kind === 'pending' ? 'To be confirmed by ' + config.owner : 'No services chosen';
  }

  function renderEstimate() {
    var state = estimate();
    estFigure.classList.toggle('is-pending', state.kind !== 'price');
    if (state.kind === 'empty') {
      estFigure.textContent = 'Choose a service';
      estNote.textContent = 'Pick at least one service from the menu. Your estimate updates as you choose.';
    } else if (state.kind === 'quote') {
      estFigure.textContent = 'Quoted from your photos';
      estNote.textContent = 'Heavy jobs are priced one by one. Add photos and ' + config.owner + ' will send your price.';
    } else if (state.kind === 'pending') {
      estFigure.textContent = 'To be confirmed';
      estNote.textContent = 'One or more of your services is priced on request. ' + config.owner + ' will confirm your price.';
    } else {
      estFigure.textContent = money(state.total);
      estNote.textContent = 'Estimated total. ' + config.owner + ' confirms the final price after he reviews your photos.';
    }
    if (quoteTotal) {
      quoteTotal.hidden = state.kind !== 'price';
      quoteTotal.textContent = state.kind === 'price' ? money(state.total) : '';
    }
    updateSteps();
  }

  /* Drawer and header count */

  function removeButton(id) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip-remove';
    button.textContent = 'Remove';
    button.setAttribute('aria-label', 'Remove ' + nameFor(id) + ' from quote');
    button.addEventListener('click', function () {
      var inDrawer = drawer.open;
      unpick(id);
      if (inDrawer) {
        drawerGo.focus();
      } else {
        focusMenuButton(id);
      }
    });
    return button;
  }

  function render() {
    menuButtons.forEach(function (button) {
      var on = isPicked(button.getAttribute('data-service'));
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      button.textContent = on ? 'Remove from quote' : 'Add to quote';
    });

    countButton.textContent = 'Quote (' + picked.length + ')';

    drawerItems.textContent = '';
    picked.forEach(function (id) {
      var row = document.createElement('li');
      var label = document.createElement('span');
      label.textContent = nameFor(id);
      row.appendChild(label);
      row.appendChild(removeButton(id));
      drawerItems.appendChild(row);
    });
    drawerItems.hidden = picked.length === 0;
    drawerEmpty.hidden = picked.length > 0;

    chosenBox.textContent = '';
    if (picked.length === 0) {
      var empty = document.createElement('p');
      empty.className = 'chosen-empty';
      empty.textContent = 'No services chosen yet. Add them from the menu above.';
      chosenBox.appendChild(empty);
    } else {
      picked.forEach(function (id) {
        var chip = document.createElement('span');
        chip.className = 'chip';
        chip.appendChild(document.createTextNode(nameFor(id)));
        chip.appendChild(removeButton(id));
        chosenBox.appendChild(chip);
      });
    }

    servicesField.value = picked.map(nameFor).join(', ');
    renderEstimate();
  }

  menuButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var id = button.getAttribute('data-service');
      if (isPicked(id)) {
        unpick(id);
      } else {
        pick(id);
      }
    });
  });

  vehicleField.addEventListener('change', function () {
    applySize(false);
    renderEstimate();
  });
  dirtField.addEventListener('change', renderEstimate);

  quoteOpen.addEventListener('click', function () {
    if (typeof drawer.showModal === 'function') {
      drawer.showModal();
    } else {
      drawer.setAttribute('open', '');
    }
    root.classList.add('is-locked');
  });

  drawer.addEventListener('close', function () {
    root.classList.remove('is-locked');
  });

  Array.prototype.forEach.call(drawer.querySelectorAll('[data-close]'), function (button) {
    button.addEventListener('click', function () {
      drawer.close();
    });
  });

  drawerGo.addEventListener('click', function () {
    drawer.close();
    quoteSection.scrollIntoView();
    quoteSection.focus({ preventScroll: true });
  });

  /* Photo dropbox: resized on the device, then held in memory until sent. */

  function setPhotoStatus(text, tone) {
    photoStatus.textContent = text;
    photoStatus.setAttribute('data-tone', tone);
  }

  function isImageFile(file) {
    return file.type.indexOf('image/') === 0 || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name || '');
  }

  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read the photo.'));
      };
      img.src = url;
    });
  }

  function resizePhoto(file) {
    return loadImage(file).then(function (img) {
      var width = img.naturalWidth;
      var height = img.naturalHeight;
      if (!width || !height) {
        throw new Error('Empty image.');
      }
      var scale = Math.min(1, maxSide / Math.max(width, height));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Could not encode the photo.'));
          }
        }, 'image/jpeg', 0.82);
      });
    }).then(function (blob) {
      return { blob: blob, url: URL.createObjectURL(blob) };
    }).catch(function () {
      return null;
    });
  }

  function renderPhotos() {
    photoList.textContent = '';
    photos.forEach(function (photo, index) {
      var item = document.createElement('li');
      var img = document.createElement('img');
      img.src = photo.url;
      img.alt = 'Car photo ' + (index + 1);
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'photo-remove';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', 'Remove car photo ' + (index + 1));
      remove.addEventListener('click', function () {
        URL.revokeObjectURL(photo.url);
        photos.splice(index, 1);
        renderPhotos();
        pickButton.focus();
      });
      item.appendChild(img);
      item.appendChild(remove);
      photoList.appendChild(item);
    });
    photoList.hidden = photos.length === 0;
    pickButton.disabled = photos.length >= photoLimit;
    pickButton.textContent = photos.length >= photoLimit
      ? 'All ' + photoLimit + ' photos added'
      : 'Choose photos (' + photos.length + ' of ' + photoLimit + ')';
    updateSteps();
  }

  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []).filter(isImageFile);
    if (files.length === 0) {
      setPhotoStatus('Choose image files, such as JPEG, PNG or HEIC.', 'error');
      return;
    }
    var room = photoLimit - photos.length;
    if (room <= 0) {
      setPhotoStatus('You already have ' + photoLimit + ' photos. Remove one to add another.', 'error');
      return;
    }
    var chosen = files.slice(0, room);
    var extra = files.length - chosen.length;
    setPhotoStatus('Preparing ' + chosen.length + (chosen.length === 1 ? ' photo.' : ' photos.'), 'info');
    Promise.all(chosen.map(resizePhoto)).then(function (results) {
      var added = 0;
      results.forEach(function (photo) {
        if (photo) {
          photos.push(photo);
          added += 1;
        }
      });
      var failed = chosen.length - added;
      renderPhotos();
      var parts = [];
      if (added) {
        parts.push(added + (added === 1 ? ' photo added.' : ' photos added.'));
      }
      if (failed) {
        parts.push("Couldn't read " + failed + (failed === 1 ? ' photo' : ' photos') + '. Try a JPEG or PNG.');
      }
      if (extra) {
        parts.push('Only ' + photoLimit + ' photos fit. Remove one to add more.');
      }
      setPhotoStatus(parts.join(' '), failed || extra ? 'error' : 'ok');
    });
  }

  function clearPhotos() {
    photos.forEach(function (photo) {
      URL.revokeObjectURL(photo.url);
    });
    photos = [];
    renderPhotos();
    setPhotoStatus('', 'info');
  }

  pickButton.addEventListener('click', function () {
    fileInput.click();
  });

  fileInput.addEventListener('change', function () {
    addFiles(fileInput.files);
    fileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach(function (type) {
    dropzone.addEventListener(type, function (event) {
      event.preventDefault();
      dropzone.classList.add('is-over');
    });
  });

  ['dragleave', 'drop'].forEach(function (type) {
    dropzone.addEventListener(type, function (event) {
      event.preventDefault();
      dropzone.classList.remove('is-over');
    });
  });

  dropzone.addEventListener('drop', function (event) {
    addFiles(event.dataTransfer && event.dataTransfer.files);
  });

  /* Sending */

  function buildRequest() {
    var values = new FormData(form);
    values.set('vehicle', selectedLabel(vehicleField));
    values.set('dirt', selectedLabel(dirtField));
    values.set('estimate', estimateSummary());
    values.set('photo_count', String(photos.length));
    photos.forEach(function (photo, index) {
      values.append('photos', photo.blob, 'car-photo-' + (index + 1) + '.jpg');
    });
    return values;
  }

  function requestText() {
    var values = new FormData(form);
    var lines = [
      'Quote request from the website',
      'Name: ' + values.get('name'),
      'Mobile: ' + values.get('mobile'),
      'Email: ' + values.get('email'),
      'Car: ' + values.get('car'),
      'Vehicle size: ' + selectedLabel(vehicleField),
      'How dirty: ' + selectedLabel(dirtField),
      'Suburb or postcode: ' + values.get('suburb'),
      'Services: ' + (picked.length ? picked.map(nameFor).join(', ') : 'none chosen'),
      'Estimate: ' + estimateSummary(),
      'Anything else: ' + values.get('message')
    ];
    if (photos.length) {
      lines.push('Photos: ' + photos.length + ' selected (not sent by this page, so attach them in your message)');
    }
    return lines.join('\n');
  }

  function sendToService() {
    submitButton.disabled = true;
    setStatus('Sending your request.', 'info');
    fetch(config.formEndpoint, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: buildRequest()
    }).then(function (response) {
      if (!response.ok) {
        throw new Error('Send failed: ' + response.status);
      }
      form.reset();
      picked = [];
      clearPhotos();
      render();
      applySize(true);
      setStatus('Request sent. Thank you. ' + config.owner + ' will reply with your estimate.', 'ok');
    }).catch(function () {
      setStatus("Your request didn't send. Try again, or message " + config.owner + ' on Facebook.', 'error');
    }).then(function () {
      submitButton.disabled = false;
    });
  }

  /* Email delivery through a form-to-email service: a plain form post, so the
     photos travel as ordinary file attachments. The page returns with ?sent=1. */
  function sendByPost() {
    var total = photos.reduce(function (sum, photo) {
      return sum + photo.blob.size;
    }, 0);
    if (total > 9 * 1024 * 1024) {
      setStatus('Your photos are too large to send together. Remove one and try again.', 'error');
      return;
    }
    submitButton.disabled = true;
    setStatus('Sending your request.', 'info');
    var values = new FormData(form);
    var post = document.createElement('form');
    post.method = 'post';
    post.action = config.formEndpoint;
    post.enctype = 'multipart/form-data';
    post.hidden = true;
    function add(name, value) {
      var input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value === null || value === undefined ? '' : String(value);
      post.appendChild(input);
    }
    // The email Jarrad gets is a two-column table, one row per field, in this order.
    // Empty answers are left out so the print-out has no blank rows.
    function clean(value) {
      return String(value === null || value === undefined ? '' : value).replace(/\s+/g, ' ').trim();
    }
    function addRow(label, value) {
      if (clean(value)) {
        add(label, clean(value));
      }
    }
    var size = vehicleField.value;
    var heavy = estimate().kind === 'quote';
    var serviceLines = picked.map(function (id) {
      var price = prices[id] ? prices[id][size] : null;
      return nameFor(id) + (heavy ? '' : ' (' + (typeof price === 'number' ? money(price) : 'price on request') + ')');
    });
    var customerName = clean(values.get('name'));
    var customerSuburb = clean(values.get('suburb'));
    var customerEmail = clean(values.get('email'));
    var sentAt = '';
    try {
      sentAt = new Date().toLocaleString('en-AU', { timeZone: 'Australia/Brisbane', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    } catch (error) {
      sentAt = new Date().toString();
    }
    add('_subject', 'Quote request: ' + customerName + (customerSuburb ? ', ' + customerSuburb : ''));
    add('_template', 'table');
    add('_captcha', 'false');
    add('_next', location.origin + location.pathname + '?sent=1#quote');
    if (customerEmail) {
      add('_replyto', customerEmail);
    }
    addRow('Name', customerName);
    addRow('Mobile', values.get('mobile'));
    addRow('Email', customerEmail);
    addRow('Suburb or postcode', customerSuburb);
    addRow('Car', values.get('car'));
    addRow('Vehicle size', selectedLabel(vehicleField));
    addRow('Condition', selectedLabel(dirtField));
    addRow('Services', serviceLines.length ? serviceLines.join(', ') : 'None chosen');
    addRow('Estimate', estimateSummary());
    addRow('Notes from customer', values.get('message'));
    var attached = 0;
    try {
      photos.forEach(function (photo, index) {
        var transfer = new DataTransfer();
        transfer.items.add(new File([photo.blob], 'car-photo-' + (index + 1) + '.jpg', { type: 'image/jpeg' }));
        var input = document.createElement('input');
        input.type = 'file';
        input.name = 'Photo ' + (index + 1);
        input.files = transfer.files;
        if (input.files.length === 1) {
          post.appendChild(input);
          attached += 1;
        }
      });
    } catch (error) {
      attached = 0;
    }
    add('Photos', photos.length
      ? attached + ' of ' + photos.length + ' attached' + (attached < photos.length ? '. Ask the customer to text the rest.' : '')
      : 'None');
    add('Sent', sentAt);
    document.body.appendChild(post);
    post.submit();
  }

  function setStatus(text, tone) {
    statusLine.textContent = text;
    statusLine.setAttribute('data-tone', tone);
  }

  function fallbackRequest() {
    var text = requestText();
    var copied = navigator.clipboard && navigator.clipboard.writeText
      ? navigator.clipboard.writeText(text)
      : Promise.reject(new Error('Clipboard unavailable'));
    var photoNote = photos.length
      ? ' Photos are not sent from this page yet, so attach them in the message.'
      : '';
    copied.then(function () {
      setStatus("Online quote requests aren't set up yet. Your details are copied. Paste them into a Facebook message to " + config.owner + '.' + photoNote, 'info');
    }, function () {
      setStatus("Online quote requests aren't set up yet. Message " + config.owner + ' on Facebook with your car and what you need.' + photoNote, 'info');
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var nothingChosen = picked.length === 0 && messageField.value.trim() === '' && photos.length === 0;
    messageField.setCustomValidity(nothingChosen ? 'Choose a service, add a photo, or describe what you need.' : '');
    if (!form.reportValidity()) {
      return;
    }
    if (config.formEndpoint && config.formMode === 'post') {
      sendByPost();
    } else if (config.formEndpoint) {
      sendToService();
    } else {
      fallbackRequest();
    }
  });

  /* Merch cart. Orders go to the owner by text or email; he confirms and arranges payment. */
  (function () {
    var dialog = document.getElementById('cart');
    if (!dialog) {
      return;
    }
    var shop = config.merch || {};
    var fab = document.getElementById('cart-fab');
    var list = document.getElementById('cart-items');
    var emptyNote = document.getElementById('cart-empty');
    var checkout = document.getElementById('cart-checkout');
    var subCell = document.getElementById('cart-sub');
    var postCell = document.getElementById('cart-post');
    var totalCell = document.getElementById('cart-total');
    var smsLink = document.getElementById('cart-sms');
    var emailLink = document.getElementById('cart-email');
    var deliveryInputs = Array.prototype.slice.call(dialog.querySelectorAll('input[name="cart-delivery"]'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-product]'));
    var catalogue = {};
    var cart = [];
    var KEY = 'dbj-cart-v1';

    cards.forEach(function (card) {
      catalogue[card.getAttribute('data-product')] = {
        name: card.getAttribute('data-name'),
        price: parseInt(card.getAttribute('data-price'), 10)
      };
    });

    function dollars(cents) {
      return currency + (cents / 100).toFixed(2);
    }

    function save() {
      try {
        localStorage.setItem(KEY, JSON.stringify(cart.map(function (line) {
          return { id: line.id, size: line.size, qty: line.qty };
        })));
      } catch (error) { /* storage is a convenience only */ }
    }

    function load() {
      try {
        var saved = JSON.parse(localStorage.getItem(KEY) || '[]');
        saved.forEach(function (line) {
          var qty = parseInt(line.qty, 10);
          if (catalogue[line.id] && qty > 0 && qty < 100) {
            cart.push({ id: String(line.id), size: String(line.size || ''), qty: qty });
          }
        });
      } catch (error) {
        cart = [];
      }
    }

    function delivery() {
      var chosen = deliveryInputs.filter(function (input) {
        return input.checked;
      })[0];
      return chosen ? chosen.value : 'pickup';
    }

    function totals() {
      var sub = 0;
      var count = 0;
      cart.forEach(function (line) {
        sub += catalogue[line.id].price * line.qty;
        count += line.qty;
      });
      var posting = delivery() === 'post';
      var postage = posting && sub < (shop.freeOver || Infinity) ? (shop.postage || 0) : 0;
      if (!shop.freeOver && posting) {
        postage = shop.postage || 0;
      }
      return { sub: sub, count: count, posting: posting, postage: postage, total: sub + postage };
    }

    function label(line) {
      return catalogue[line.id].name + (line.size ? ' (' + line.size + ')' : '');
    }

    function orderText() {
      var sum = totals();
      var lines = ['Hi ' + config.owner + ", I'd like to order:"];
      cart.forEach(function (line) {
        lines.push(line.qty + ' x ' + label(line) + ' ' + dollars(catalogue[line.id].price * line.qty));
      });
      lines.push('Delivery: ' + (sum.posting
        ? 'Post (' + (sum.postage ? dollars(sum.postage) : 'free') + ')'
        : 'Pickup or drop off' + (shop.area ? ' on the ' + shop.area : '')));
      lines.push('Total: ' + dollars(sum.total));
      lines.push('My name: ');
      if (sum.posting) {
        lines.push('Post to: ');
      }
      return lines.join('\n');
    }

    function qtyButton(text, name, onClick) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'cart-qty';
      button.textContent = text;
      button.setAttribute('aria-label', name);
      button.addEventListener('click', onClick);
      return button;
    }

    function renderCart() {
      var sum = totals();
      fab.hidden = sum.count === 0;
      fab.textContent = 'Cart (' + sum.count + ')';
      list.textContent = '';
      cart.forEach(function (line, index) {
        var row = document.createElement('li');
        var name = document.createElement('span');
        name.className = 'cart-line__name';
        name.textContent = label(line);
        var price = document.createElement('span');
        price.className = 'cart-line__price';
        price.textContent = dollars(catalogue[line.id].price * line.qty);
        var controls = document.createElement('div');
        controls.className = 'cart-line__controls';
        var qty = document.createElement('span');
        qty.textContent = line.qty;
        controls.appendChild(qtyButton('\u2212', 'One fewer ' + label(line), function () {
          line.qty -= 1;
          if (line.qty < 1) {
            cart.splice(index, 1);
          }
          update();
        }));
        controls.appendChild(qty);
        controls.appendChild(qtyButton('+', 'One more ' + label(line), function () {
          if (line.qty < 20) {
            line.qty += 1;
          }
          update();
        }));
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'chip-remove';
        remove.textContent = 'Remove';
        remove.setAttribute('aria-label', 'Remove ' + label(line) + ' from cart');
        remove.addEventListener('click', function () {
          cart.splice(index, 1);
          update();
        });
        controls.appendChild(remove);
        row.appendChild(name);
        row.appendChild(price);
        row.appendChild(controls);
        list.appendChild(row);
      });
      emptyNote.hidden = cart.length > 0;
      checkout.hidden = cart.length === 0;
      subCell.textContent = dollars(sum.sub);
      postCell.textContent = sum.posting ? (sum.postage ? dollars(sum.postage) : 'Free postage') : 'Free';
      totalCell.textContent = dollars(sum.total);
      var text = encodeURIComponent(orderText());
      smsLink.hidden = !shop.phone;
      smsLink.href = 'sms:' + shop.phone + '?&body=' + text;
      emailLink.hidden = !config.email;
      emailLink.href = 'mailto:' + config.email + '?subject=' + encodeURIComponent('Clothing order') + '&body=' + text;
    }

    function update() {
      save();
      renderCart();
    }

    cards.forEach(function (card) {
      var button = card.querySelector('button.product__add');
      if (!button) {
        return;
      }
      var sizeGroup = card.querySelector('.sizes');
      var sizeInputs = Array.prototype.slice.call(card.querySelectorAll('.size-chip input'));
      var note = card.querySelector('.product__msg');
      var resetTimer = null;
      sizeInputs.forEach(function (input) {
        input.addEventListener('change', function () {
          sizeGroup.classList.remove('is-missing');
          note.textContent = '';
        });
      });
      button.addEventListener('click', function () {
        var id = card.getAttribute('data-product');
        var chosen = sizeInputs.filter(function (input) {
          return input.checked;
        })[0];
        var size = chosen ? chosen.value : '';
        if (sizeInputs.length && !size) {
          note.textContent = 'Choose a size first.';
          note.removeAttribute('data-tone');
          sizeGroup.classList.add('is-missing');
          sizeInputs[0].focus();
          return;
        }
        var existing = cart.filter(function (line) {
          return line.id === id && line.size === size;
        })[0];
        if (existing) {
          existing.qty = Math.min(20, existing.qty + 1);
        } else {
          cart.push({ id: id, size: size, qty: 1 });
        }
        note.textContent = 'Added to cart.';
        note.setAttribute('data-tone', 'ok');
        button.textContent = 'Added';
        button.classList.add('is-added');
        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () {
          button.textContent = 'Add to cart';
          button.classList.remove('is-added');
        }, 1400);
        fab.classList.remove('is-bumped');
        void fab.offsetWidth;
        fab.classList.add('is-bumped');
        update();
      });
    });

    deliveryInputs.forEach(function (input) {
      input.addEventListener('change', renderCart);
    });

    fab.addEventListener('click', function () {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      root.classList.add('is-locked');
    });

    dialog.addEventListener('close', function () {
      root.classList.remove('is-locked');
    });

    Array.prototype.forEach.call(dialog.querySelectorAll('[data-close]'), function (button) {
      button.addEventListener('click', function () {
        dialog.close();
      });
    });

    load();
    renderCart();
  })();

  /* Vehicle size switch: reprices the menu and stays in step with the form. */
  var sizeInputs = Array.prototype.slice.call(document.querySelectorAll('input[name="menu-size"]'));
  var priceBlocks = Array.prototype.slice.call(document.querySelectorAll('.menu__price[data-prices]'));

  function sizeLabel(size) {
    for (var i = 0; i < sizeInputs.length; i++) {
      if (sizeInputs[i].value === size) {
        return sizeInputs[i].parentNode.textContent.trim();
      }
    }
    return '';
  }

  /* The final value is recorded at once; the count is only how it is shown. */
  function countTo(el, to, instant) {
    var from = parseFloat(el.getAttribute('data-value'));
    el.setAttribute('data-value', to);
    var token = (el.countToken || 0) + 1;
    el.countToken = token;
    if (instant || reduceMotion || isNaN(from) || from === to || !window.requestAnimationFrame) {
      el.textContent = money(to);
      return;
    }
    var start = null;
    function frame(now) {
      if (el.countToken !== token) {
        return;
      }
      if (start === null) {
        start = now;
      }
      var t = Math.min(1, (now - start) / 380);
      el.textContent = money(from + (to - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) {
        window.requestAnimationFrame(frame);
      }
    }
    window.requestAnimationFrame(frame);
  }

  function applySize(instant) {
    var size = vehicleField.value;
    var label = sizeLabel(size);
    sizeInputs.forEach(function (input) {
      input.checked = input.value === size;
    });
    priceBlocks.forEach(function (block) {
      var table = {};
      try {
        table = JSON.parse(block.getAttribute('data-prices')) || {};
      } catch (error) {
        table = {};
      }
      if (typeof table[size] === 'number') {
        block.querySelector('.menu__from').textContent = label;
        countTo(block.querySelector('.menu__figure'), table[size], instant);
      }
    });
  }

  sizeInputs.forEach(function (input) {
    input.addEventListener('change', function () {
      if (input.checked) {
        vehicleField.value = input.value;
        applySize(false);
        renderEstimate();
      }
    });
  });

  /* Estimate steps tick off as each part is filled in. */
  var stepItems = Array.prototype.slice.call(document.querySelectorAll('#steps [data-step]'));

  function updateSteps() {
    if (!stepItems) {
      return;
    }
    var done = {
      services: picked.length > 0,
      car: form.elements.car.value.trim() !== '',
      photos: photos.length > 0,
      details: form.elements.name.value.trim() !== '' && form.elements.mobile.value.trim() !== ''
    };
    stepItems.forEach(function (item) {
      var isDone = !!done[item.getAttribute('data-step')];
      item.setAttribute('data-done', isDone ? 'true' : 'false');
      var state = item.querySelector('.steps__state');
      if (state) {
        state.textContent = isDone ? 'Done: ' : '';
      }
    });
  }

  form.addEventListener('input', updateSteps);

  /* Reviews row: previous and next, and a count of where you are. */
  (function () {
    var track = document.getElementById('reviews-track');
    var prev = document.getElementById('reviews-prev');
    var next = document.getElementById('reviews-next');
    var count = document.getElementById('reviews-count');
    if (!track || !prev || !next || !count || !track.children.length) {
      return;
    }
    var cards = track.children;
    var queued = false;
    var seen = !('IntersectionObserver' in window);
    if (!seen) {
      new IntersectionObserver(function (entries, watcher) {
        if (entries[0].isIntersecting) {
          seen = true;
          watcher.disconnect();
          paint();
        }
      }, { threshold: 0.35 }).observe(track);
    }

    function metrics() {
      var style = window.getComputedStyle(track);
      var gap = parseFloat(style.columnGap) || 0;
      var step = cards[0].getBoundingClientRect().width + gap;
      var room = track.clientWidth - (parseFloat(style.paddingLeft) || 0) + gap;
      return { step: step, visible: Math.max(1, Math.floor(room / step)) };
    }

    function paint() {
      queued = false;
      var m = metrics();
      var total = cards.length;
      var atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      var first = atEnd ? Math.max(1, total - m.visible + 1) : Math.min(total, Math.floor((track.scrollLeft + m.step / 2) / m.step) + 1);
      var last = Math.min(total, first + m.visible - 1);
      count.textContent = (first === last ? first : first + ' to ' + last) + ' of ' + total;
      for (var i = 0; i < total; i++) {
        cards[i].classList.toggle('is-live', seen && i >= first - 1 && i < last);
      }
      prev.disabled = track.scrollLeft < 4;
      next.disabled = atEnd;
    }

    function move(direction) {
      var m = metrics();
      track.scrollBy({ left: direction * m.step * m.visible, behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    prev.addEventListener('click', function () {
      move(-1);
    });
    next.addEventListener('click', function () {
      move(1);
    });
    track.addEventListener('scroll', function () {
      if (!queued) {
        queued = true;
        window.requestAnimationFrame(paint);
      }
    }, { passive: true });
    window.addEventListener('resize', paint);
    paint();
  })();

  /* Header: reading progress, the section in view, and whether the studio is behind it.
     The phone bar rises once the buttons in the hero have gone, and steps aside for the last stop. */
  (function () {
    var head = document.getElementById('site-head');
    var line = document.getElementById('scroll-line');
    var bar = document.getElementById('sticky-bar');
    var hero = document.getElementById('hero');
    var finale = document.querySelector('.finale');
    var stations = Array.prototype.slice.call(document.querySelectorAll('[data-station]'));
    var links = Array.prototype.slice.call(document.querySelectorAll('.site-nav > a[href^="#"]'));
    var queued = false;

    function paint() {
      queued = false;
      var max = root.scrollHeight - window.innerHeight;
      var y = window.pageYOffset || root.scrollTop || 0;
      if (line) {
        line.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, y / max)) : 0) + ')';
      }
      var clear = stations.some(function (el) {
        var box = el.getBoundingClientRect();
        return box.top <= 60 && box.bottom > 60 && !(el.id === 'merch' && box.top < -120);
      });
      head.classList.toggle('is-clear', clear);
      if (bar && hero) {
        var last = finale ? finale.getBoundingClientRect() : null;
        var busy = hero.getBoundingClientRect().bottom > window.innerHeight * 0.45 || (last && last.top < window.innerHeight * 0.5 && last.bottom > window.innerHeight * 0.5);
        bar.classList.toggle('is-up', !busy);
      }
      var mark = window.innerHeight * 0.4;
      var current = '';
      links.forEach(function (link) {
        var target = document.getElementById(link.getAttribute('href').slice(1));
        if (target) {
          var box = target.getBoundingClientRect();
          if (box.top <= mark && box.bottom > mark) {
            current = link.getAttribute('href');
          }
        }
      });
      links.forEach(function (link) {
        if (link.getAttribute('href') === current) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    function request() {
      if (!queued) {
        queued = true;
        window.requestAnimationFrame(paint);
      }
    }

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    paint();
  })();

  /* Towns: one choice, shared by the list, the map and the message. */
  var studio = null;
  var townPicked = 0;
  var askPaint = null;
  var towns = (config.studio && config.studio.map ? config.studio.map.towns : []).map(function (town) {
    return town.n;
  });

  function pickTown(index, drive) {
    if (!towns[index]) {
      return;
    }
    townPicked = index;
    Array.prototype.forEach.call(document.querySelectorAll('[data-town]'), function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-town')) === String(index) ? 'true' : 'false');
    });
    var name = document.getElementById('town-name');
    var cta = document.getElementById('town-cta');
    if (name && cta) {
      name.textContent = towns[index];
      if (config.text) {
        cta.href = 'sms:' + config.text + '?&body=' + encodeURIComponent('Hi ' + config.owner + ", I'd like a quote for a car detail in " + towns[index] + '.');
      }
    }
    var radio = document.querySelector('input[name="ask-town"][value="' + towns[index] + '"]');
    if (radio && !radio.checked) {
      radio.checked = true;
      if (askPaint) {
        askPaint();
      }
    }
    if (studio && drive) {
      studio.go(index);
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-town], [data-label]'), function (el) {
    el.addEventListener('click', function () {
      pickTown(parseInt(el.getAttribute('data-town') || el.getAttribute('data-label'), 10), true);
    });
  });

  /* Three taps write the first message. */
  (function () {
    var box = document.getElementById('asker');
    if (!box) {
      return;
    }
    var text = document.getElementById('asker-text');
    var sms = document.getElementById('asker-sms');
    var mail = document.getElementById('asker-mail');

    function value(name) {
      var on = box.querySelector('input[name="' + name + '"]:checked');
      return on ? on.value : '';
    }

    askPaint = function () {
      var line = 'Hi ' + config.owner + ", I'd like a quote. " + value('ask-car') + ', ' + value('ask-job') + ', in ' + value('ask-town') + '.';
      text.textContent = line;
      if (sms) {
        sms.href = 'sms:' + config.text + '?&body=' + encodeURIComponent(line);
      }
      if (mail) {
        mail.href = 'mailto:' + config.email + '?subject=' + encodeURIComponent('Quote request') + '&body=' + encodeURIComponent(line);
      }
    };

    box.addEventListener('change', function (event) {
      askPaint();
      if (event.target.name === 'ask-town') {
        pickTown(towns.indexOf(event.target.value), true);
      }
    });
    askPaint();
  })();

  /* The studio: the 3D scene behind the page. It is fetched after the page has loaded, and only
     where it will run well. Until then, and everywhere else, stills of the same scene stand in. */
  (function () {
    var box = document.getElementById('studio');
    var canvas = document.getElementById('studio-canvas');
    if (!box || !canvas) {
      return;
    }
    var setup = config.studio || {};
    var wish = (/[?&]studio=(\w+)/.exec(window.location.search) || [])[1] || '';
    var link = navigator.connection || {};
    var able = typeof window.WebGL2RenderingContext !== 'undefined' && typeof window.DecompressionStream !== 'undefined' && !reduceMotion && !link.saveData && !/2g$/.test(link.effectiveType || '');
    if (wish === 'off') {
      able = false;
    } else if (wish === 'force' || wish === 'manual') {
      able = true;
    }
    var live = false;
    var still = document.getElementById('studio-still');
    var shown = 'hero';
    var stations = Array.prototype.slice.call(document.querySelectorAll('[data-station]'));

    function stationInView() {
      var middle = window.innerHeight / 2;
      for (var i = 0; i < stations.length; i++) {
        var edge = stations[i].getBoundingClientRect();
        if (edge.top <= middle && edge.bottom > middle) {
          return stations[i].getAttribute('data-station');
        }
      }
      return '';
    }

    var shade = document.getElementById('studio-shade');
    var sides = { dirt: '1,0', wash: '0,1', polish: '1,0', beads: '0,1', inside: '1,0', done: '0,1', finale: '1,0' };

    function shadeFor(name) {
      var stacked = window.matchMedia && window.matchMedia('(max-aspect-ratio: 82/100), (max-width: 60rem) and (min-height: 32.01rem)').matches;
      var side = (sides[name] || '0,0').split(',');
      shade.style.setProperty('--sl', stacked ? 0 : side[0]);
      shade.style.setProperty('--sr', stacked ? 0 : side[1]);
      shade.style.setProperty('--sb', stacked && name !== 'cloth' ? (name === 'hero' ? 0.8 : 1) : 0);
    }

    function swapStill() {
      if (live) {
        return;
      }
      var name = stationInView();
      if (!name || name === shown || name === 'map') {
        return;
      }
      shown = name;
      shadeFor(name);
      var next = new Image();
      next.className = 'studio__still';
      next.alt = '';
      next.onload = function () {
        if (shown !== name || live) {
          return;
        }
        var old = still;
        still = next;
        box.insertBefore(next, canvas);
        void next.offsetWidth;
        next.classList.add('is-on');
        window.setTimeout(function () {
          if (old && old.parentNode && !old.id) {
            old.parentNode.removeChild(old);
          } else if (old) {
            old.classList.remove('is-on');
          }
        }, 520);
      };
      next.src = setup.stills + name + (window.innerWidth / window.innerHeight < 0.82 ? '-tall' : '-wide') + '.webp' + setup.stillsV;
      if (name === 'hero') {
        next.id = 'studio-still';
      }
    }

    var queued = false;
    window.addEventListener('scroll', function () {
      if (!live && !queued) {
        queued = true;
        window.requestAnimationFrame(function () {
          queued = false;
          swapStill();
        });
      }
    }, { passive: true });

    /* Some sections are shorter without the studio. Whoever is reading keeps their place. */
    function keepPlace(change) {
      var middle = window.innerHeight / 2;
      var blocks = document.querySelectorAll('.hero, .act, .services, .quote, .reviews, .reach, .merch, .finale, .contact__body, .site-foot');
      var held = null;
      var part = 0;
      Array.prototype.forEach.call(blocks, function (block) {
        var box = block.getBoundingClientRect();
        if (box.height && box.top <= middle && box.bottom > middle) {
          held = block;
          part = (middle - box.top) / box.height;
        }
      });
      change();
      if (held && window.pageYOffset > 4) {
        var now = held.getBoundingClientRect();
        window.scrollTo({ top: window.pageYOffset + now.top + part * now.height - middle, behavior: 'instant' });
      }
    }

    function without() {
      live = false;
      studio = null;
      keepPlace(function () {
        root.classList.remove('gl', 'is-wiping');
        root.classList.add('no-gl');
      });
      shown = '';
      swapStill();
    }

    if (!able) {
      without();
      return;
    }

    /* Wiping the dirt off. The ring from the badge is the cloth. */
    var ring = document.getElementById('cloth-ring');
    var hint = document.getElementById('wipe');
    var hintText = document.getElementById('wipe-text');
    var pad = document.getElementById('hero-pad');
    var down = false;

    function ringAt(x, y, on) {
      ring.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      ring.classList.toggle('is-on', on);
    }

    if (pad) {
      pad.addEventListener('pointerdown', function (event) {
        if (!studio) {
          return;
        }
        down = true;
        studio.grab();
        studio.lift();
        if (event.pointerType !== 'mouse') {
          studio.wipe(event.clientX, event.clientY);
        }
      });
      pad.addEventListener('pointermove', function (event) {
        if (!studio) {
          return;
        }
        if (event.pointerType === 'mouse') {
          var over = !studio.spotless() && studio.over(event.clientX, event.clientY);
          root.classList.toggle('is-wiping', over);
          ringAt(event.clientX, event.clientY, over);
          if (over) {
            studio.grab();
            studio.wipe(event.clientX, event.clientY);
          } else {
            studio.lift();
          }
        } else if (down) {
          studio.wipe(event.clientX, event.clientY);
        }
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (type) {
        pad.addEventListener(type, function () {
          down = false;
          root.classList.remove('is-wiping');
          ring.classList.remove('is-on');
          if (studio) {
            studio.lift();
          }
        });
      });
    }

    var polish = document.getElementById('act-polish');
    if (polish) {
      ['pointermove', 'pointerdown'].forEach(function (type) {
        polish.addEventListener(type, function () {
          if (studio) {
            studio.shine();
          }
        });
      });
    }

    var colours = document.getElementById('colours');
    if (colours) {
      colours.addEventListener('change', function (event) {
        var label = document.getElementById('colour-name');
        if (label) {
          label.textContent = event.target.parentNode.textContent.trim();
        }
        if (studio) {
          studio.paint(event.target.value);
        }
      });
    }

    function begin() {
      if (!window.DBJStage) {
        without();
        return;
      }
      var stage = window.DBJStage.start({
        canvas: canvas,
        base: setup.base,
        v: setup.v,
        map: setup.map,
        manual: wish === 'manual',
        force: wish === 'force',
        shade: document.getElementById('studio-shade'),
        labels: Array.prototype.slice.call(document.querySelectorAll('[data-label]')),
        onReady: function () {
          live = true;
          studio = stage;
          root.classList.remove('no-gl');
          root.classList.add('gl');
          if (townPicked) {
            stage.go(townPicked);
          }
        },
        onFail: without,
        onGhost: function (at) {
          if (at) {
            ringAt(at[0], at[1], true);
          } else {
            ring.classList.remove('is-on');
          }
        },
        onClean: function (part) {
          hint.style.setProperty('--clean', part.toFixed(3));
        },
        onSpotless: function () {
          root.classList.remove('is-wiping');
          ring.classList.remove('is-on');
          hintText.textContent = 'Good as new';
        }
      });
      window.DBJ = stage;
      stage.ready.catch(without);
    }

    function fetchStudio() {
      var tag = document.createElement('script');
      tag.src = setup.base + 'studio.js' + setup.v;
      tag.async = true;
      tag.onload = begin;
      tag.onerror = without;
      document.head.appendChild(tag);
    }

    if (document.readyState === 'complete') {
      fetchStudio();
    } else {
      window.addEventListener('load', function () {
        window.setTimeout(fetchStudio, 30);
      });
    }
  })();

  /* First paint of the form, menu and estimate. */
  render();
  renderPhotos();
  applySize(true);

  if (/[?&]sent=1/.test(location.search)) {
    setStatus('Request sent. Thank you. ' + config.owner + ' will reply with your estimate.', 'ok');
    if (window.history && history.replaceState) {
      history.replaceState(null, '', location.pathname + '#quote');
    }
  }
})();
