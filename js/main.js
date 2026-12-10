// ===== Clean URL Normalization (Remove .html on http/https) =====
(function normalizeCleanUrl() {
  if (window.location.protocol === 'file:' || !window.history || !window.history.replaceState) return;
  const path = window.location.pathname;
  let nextPath = null;
  if (/\/index\.html$/i.test(path)) {
    nextPath = path.replace(/index\.html$/i, '');
  } else if (/\.html$/i.test(path)) {
    nextPath = path.replace(/\.html$/i, '');
  }
  if (nextPath !== null && nextPath !== path) {
    window.history.replaceState(null, '', nextPath + window.location.search + window.location.hash);
  }

  const cleanUrl = window.location.origin + window.location.pathname;
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.setAttribute('href', cleanUrl);
  const ogUrl = document.querySelector('meta[property="og:url"]');
  if (ogUrl) ogUrl.setAttribute('content', cleanUrl);
})();

function initLocalFileLinks() {
  if (window.location.protocol !== 'file:') return;
  const pageMap = {
    './': 'index.html',
    '/': 'index.html',
    'about': 'about.html',
    'gallery': 'gallery.html',
    'gallary': 'gallery.html',
    'booking': 'booking.html',
    'contact': 'contact.html'
  };
  document.querySelectorAll('a[href]').forEach(link => {
    const rawHref = link.getAttribute('href');
    if (!rawHref || /^(https?:|mailto:|tel:|sms:|weixin:|#)/i.test(rawHref)) return;
    const [base, hashPart] = rawHref.split('#');
    const [pathPart, queryPart] = base.split('?');
    const normalized = pathPart.replace(/^\.\//, './');
    if (pageMap[normalized]) {
      const target = pageMap[normalized] + (queryPart ? `?${queryPart}` : '') + (hashPart ? `#${hashPart}` : '');
      link.setAttribute('href', target);
    }
  });
}

// ===== DOM Ready =====
document.addEventListener('DOMContentLoaded', () => {
  initLocalFileLinks();
  initNavigation();
  initScrollReveal();
  initMobileMenu();
  initCurrentPage();
  initCounters();
  initLanguageSwitcher();
  initBookingChannelModal();
});

// ===== Navigation =====
function initNavigation() {
  const nav = document.querySelector('nav');
  if (!nav) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      nav.classList.add('nav-scrolled', 'bg-white', 'shadow-md');
      nav.classList.remove('bg-white/95');
    } else {
      nav.classList.remove('nav-scrolled', 'shadow-md');
      nav.classList.add('bg-white/95');
    }
  });
}

// ===== Mobile Menu =====
function initMobileMenu() {
  const menuBtn = document.getElementById('menuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const menuIcon = menuBtn ? menuBtn.querySelector('i') : null;

  if (!menuBtn || !mobileMenu) return;

  menuBtn.addEventListener('click', () => {
    mobileMenu.classList.toggle('hidden');
    if (menuIcon) {
      menuIcon.classList.toggle('fa-bars');
      menuIcon.classList.toggle('fa-xmark');
    }
  });

  // Close menu when clicking a link
  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileMenu.classList.add('hidden');
      if (menuIcon) {
        menuIcon.classList.add('fa-bars');
        menuIcon.classList.remove('fa-xmark');
      }
    });
  });
}

// ===== Current Page Highlight =====
function normalizePageSlug(raw) {
  const clean = (raw || '')
    .split('#')[0]
    .split('?')[0]
    .replace(/\/+$/, '')
    .split('/')
    .pop()
    .replace(/\.html?$/i, '');
  return (!clean || clean === '.' || clean === 'index') ? 'index' : clean.toLowerCase();
}

function initCurrentPage() {
  const currentPage = normalizePageSlug(window.location.pathname);
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = normalizePageSlug(link.getAttribute('href'));
    if (href === currentPage) {
      link.classList.add('active');
    }
  });
}

// ===== Scroll Reveal =====
function initScrollReveal() {
  const reveals = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
  if (!reveals.length) return;

  if (!('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.01, rootMargin: '0px' });

  reveals.forEach(el => observer.observe(el));
}

// ===== Counter Animation =====
function initCounters() {
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(el => observer.observe(el));
}

function animateCounter(el) {
  const target = parseInt(el.getAttribute('data-count'));
  const suffix = el.getAttribute('data-suffix') || '';
  const duration = 2000;
  const start = performance.now();

  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.floor(eased * target);
    el.textContent = current.toLocaleString() + suffix;

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

// ===== Seat Booking System =====
function initSeatBooking() {
  const seats = document.querySelectorAll('.seat:not(.seat-booked)');
  const selectedSeatsDisplay = document.getElementById('selectedSeats');
  const totalPriceDisplay = document.getElementById('totalPrice');
  const bookingForm = document.getElementById('bookingForm');
  const selectedSeatsInput = document.getElementById('selectedSeatsInput');

  let selectedSeats = [];

  seats.forEach(seat => {
    seat.addEventListener('click', () => {
      const seatNum = seat.getAttribute('data-seat');

      if (seat.classList.contains('seat-selected')) {
        seat.classList.remove('seat-selected');
        selectedSeats = selectedSeats.filter(s => s !== seatNum);
      } else {
        seat.classList.add('seat-selected');
        selectedSeats.push(seatNum);
      }

      updateBookingSummary(selectedSeats);
    });
  });

  if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleBooking(bookingForm, selectedSeats);
    });
  }
}

function updateBookingSummary(selectedSeats) {
  const display = document.getElementById('selectedSeats');
  const priceDisplay = document.getElementById('totalPrice');
  const countDisplay = document.getElementById('seatCount');
  const routeSelect = document.getElementById('route');
  const seatsInput = document.getElementById('selectedSeatsInput');

  if (display) {
    display.textContent = selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None';
  }

  if (countDisplay) {
    countDisplay.textContent = selectedSeats.length;
  }

  if (seatsInput) {
    seatsInput.value = selectedSeats.join(',');
  }

  if (priceDisplay && routeSelect) {
    const route = routeSelect.value;
    let pricePerSeat = 0;
    if (route === 'zhangmu-ktm') pricePerSeat = 95;
    else if (route === 'ktm-zhangmu') pricePerSeat = 90;

    const total = selectedSeats.length * pricePerSeat;
    priceDisplay.textContent = total > 0 ? `¥${total} RMB` : '¥0 RMB';
  }
}

let pendingBooking = null;

function handleBooking(form, selectedSeats) {
  if (selectedSeats.length === 0) {
    showToast('Please select at least one seat', 'warning');
    return;
  }

  const formData = new FormData(form);
  const name = formData.get('name');
  const phone = formData.get('phone');
  const route = formData.get('route');
  const date = formData.get('date');
  const notes = (formData.get('notes') || '').trim();
  const seats = selectedSeats.join(', ');

  const routeName = route === 'zhangmu-ktm'
    ? 'Zhangmuport → Kathmandu'
    : 'Kathmandu → Zhangmuport';

  const pricePerSeat = route === 'zhangmu-ktm' ? 95 : 90;
  const total = selectedSeats.length * pricePerSeat;

  let message = `🚙 *New Booking Request*
━━━━━━━━━━━━━━
👤 *Name:* ${name}
📞 *Phone:* ${phone}
🗺️ *Route:* ${routeName}
📅 *Date:* ${date}
💺 *Seats:* ${seats}
💰 *Total:* ¥${total} RMB`;

  if (notes) {
    message += `\n📝 *Notes:* ${notes}`;
  }

  message += `\n━━━━━━━━━━━━━━\n_Sent from Zhangmu Tours Website_`;

  pendingBooking = {
    name,
    phone,
    routeName,
    date,
    seats,
    total,
    message
  };

  openBookingChannelModal(pendingBooking);
}

function openWhatsAppUrl(whatsappUrl) {
  const opened = window.open(whatsappUrl, '_blank', 'noopener');
  if (!opened) {
    window.location.href = whatsappUrl;
  }
}

function openBookingChannelModal(booking) {
  const modal = document.getElementById('bookingChannelModal');
  if (!modal) {
    // Fallback if modal element is absent
    const whatsappUrl = `https://wa.me/9779851254855?text=${encodeURIComponent(booking.message)}`;
    openWhatsAppUrl(whatsappUrl);
    return;
  }

  const routeEl = document.getElementById('modalRouteText');
  const dateEl = document.getElementById('modalDateText');
  const seatsEl = document.getElementById('modalSeatsText');
  const totalEl = document.getElementById('modalTotalText');
  const wechatBox = document.getElementById('wechatConfirmBox');

  if (routeEl) routeEl.textContent = booking.routeName;
  if (dateEl) dateEl.textContent = booking.date;
  if (seatsEl) seatsEl.textContent = booking.seats;
  if (totalEl) totalEl.textContent = `¥${booking.total} RMB`;
  if (wechatBox) wechatBox.classList.add('hidden');

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeBookingChannelModal() {
  const modal = document.getElementById('bookingChannelModal');
  if (!modal) return;
  modal.classList.remove('active');
  document.body.style.overflow = '';
}

function isMobileDevice() {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && window.innerWidth < 1024);
}

function redirectToWeChat(options = {}) {
  const { message = '', onFallback = null } = options;
  const isMobile = isMobileDevice();
  const wechatWebUrl = 'https://web.wechat.com/';
  const wechatAppUri = 'weixin://';

  let appOpened = false;
  const markOpened = () => {
    if (document.hidden) appOpened = true;
  };
  const onBlur = () => {
    appOpened = true;
  };

  document.addEventListener('visibilitychange', markOpened);
  window.addEventListener('pagehide', onBlur);
  window.addEventListener('blur', onBlur);

  const cleanup = () => {
    document.removeEventListener('visibilitychange', markOpened);
    window.removeEventListener('pagehide', onBlur);
    window.removeEventListener('blur', onBlur);
  };

  // Trigger WeChat app URI (mobile WeChat app or desktop WeChat app)
  const triggerLink = document.createElement('a');
  triggerLink.href = wechatAppUri;
  triggerLink.style.display = 'none';
  document.body.appendChild(triggerLink);
  triggerLink.click();
  document.body.removeChild(triggerLink);

  // If app does not open within 1.4s, fall back cleanly
  setTimeout(() => {
    cleanup();
    if (!appOpened && !document.hidden) {
      if (!isMobile) {
        // Desktop: try opening WeChat Web tab without hijacking the modal
        const openedTab = window.open(wechatWebUrl, '_blank', 'noopener');
        if (openedTab) {
          showToast('WeChat app not detected — opening WeChat Web...', 'info');
        } else {
          showToast('WeChat app not detected — click "WeChat Web" or copy ID paasang1234 (9851254855).', 'info');
        }
      } else {
        // Phone: if WeChat URI didn't switch apps, notify user with SMS / Web fallback
        showToast('Open WeChat & message 9851254855 (ID: paasang1234).', 'info');
      }
      if (typeof onFallback === 'function') {
        onFallback(isMobile, message);
      }
    }
  }, 1400);
}

function initBookingChannelModal() {
  const modal = document.getElementById('bookingChannelModal');
  if (!modal) return;

  const closeBtn = document.getElementById('closeBookingModal');
  const whatsappBtn = document.getElementById('bookViaWhatsappBtn');
  const wechatBtn = document.getElementById('bookViaWechatBtn');
  const copyMsgBtn = document.getElementById('copyWechatMsgBtn');
  const copyIdBtn = document.getElementById('copyWechatIdBtn');
  const smsFallbackBtn = document.getElementById('smsWechatFallbackBtn');
  const wechatBox = document.getElementById('wechatConfirmBox');

  if (closeBtn) {
    closeBtn.addEventListener('click', closeBookingChannelModal);
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeBookingChannelModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      closeBookingChannelModal();
    }
  });

  if (whatsappBtn) {
    whatsappBtn.addEventListener('click', () => {
      if (!pendingBooking) return;
      const whatsappUrl = `https://wa.me/9779851254855?text=${encodeURIComponent(pendingBooking.message)}`;
      openWhatsAppUrl(whatsappUrl);
      showToast('Redirecting to WhatsApp...', 'success');
      closeBookingChannelModal();
    });
  }

  if (wechatBtn) {
    wechatBtn.addEventListener('click', () => {
      if (!pendingBooking) return;
      copyTextToClipboard(pendingBooking.message);

      if (smsFallbackBtn) {
        smsFallbackBtn.href = `sms:9851254855?body=${encodeURIComponent(pendingBooking.message)}`;
      }

      if (wechatBox) {
        wechatBox.classList.remove('hidden');
        setTimeout(() => {
          wechatBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 60);
      }

      showToast('Booking copied! Opening WeChat...', 'success');
      redirectToWeChat({ message: pendingBooking.message });
    });
  }

  if (copyMsgBtn) {
    copyMsgBtn.addEventListener('click', async () => {
      if (!pendingBooking) return;
      await copyTextToClipboard(pendingBooking.message);
      showToast('Booking details copied! Paste in WeChat (9851254855 / paasang1234).', 'success');
    });
  }

  if (copyIdBtn) {
    copyIdBtn.addEventListener('click', async () => {
      await copyTextToClipboard('paasang1234');
      showToast('WeChat ID "paasang1234" copied!', 'success');
    });
  }
}

function openWeChatContact(e) {
  if (e) e.preventDefault();

  let modal = document.getElementById('wechatGlobalModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'wechatGlobalModal';
    modal.className = 'booking-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `
      <div class="booking-modal-card bg-white rounded-2xl max-w-sm w-full p-5 sm:p-7 shadow-2xl border border-stone-100 relative">
        <button type="button" id="closeWechatGlobalModal" class="absolute top-3 right-3 w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition cursor-pointer" aria-label="Close">
          <i class="fa-solid fa-xmark"></i>
        </button>
        <div class="text-center mb-5">
          <div class="w-12 h-12 sm:w-14 sm:h-14 bg-[#07C160]/15 text-[#07C160] rounded-2xl flex items-center justify-center mx-auto mb-3">
            <i class="fa-brands fa-weixin text-2xl sm:text-3xl"></i>
          </div>
          <h3 class="text-xl font-bold text-stone-900">Connect on WeChat</h3>
          <p class="text-stone-500 text-xs sm:text-sm mt-1">Opening WeChat — or add us using our ID or phone number</p>
        </div>
        <div class="bg-stone-50 rounded-xl p-4 space-y-3 border border-stone-200 text-sm mb-5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-stone-500">WeChat ID</span>
            <div class="flex items-center gap-2">
              <strong class="text-stone-900">paasang1234</strong>
              <button type="button" data-copy="paasang1234" class="wechat-copy-pill px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-emerald-50 hover:border-emerald-500 cursor-pointer">Copy</button>
            </div>
          </div>
          <div class="flex items-center justify-between gap-2 pt-2 border-t border-stone-200">
            <span class="text-stone-500">Number</span>
            <div class="flex items-center gap-2">
              <strong class="text-stone-900">9851254855</strong>
              <button type="button" data-copy="9851254855" class="wechat-copy-pill px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-emerald-50 hover:border-emerald-500 cursor-pointer">Copy</button>
            </div>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a href="weixin://" class="w-full py-2.5 px-4 rounded-xl bg-[#07C160] hover:bg-[#06ad56] text-white text-sm font-semibold text-center transition inline-flex items-center justify-center gap-2">
            <i class="fa-brands fa-weixin"></i> Open App
          </a>
          <a href="https://web.wechat.com/" target="_blank" rel="noopener" class="w-full py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-900 text-white text-sm font-semibold text-center transition inline-flex items-center justify-center gap-2">
            <i class="fa-solid fa-globe"></i> WeChat Web
          </a>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.querySelector('#closeWechatGlobalModal').addEventListener('click', () => {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    });
    modal.addEventListener('click', (ev) => {
      if (ev.target === modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
    modal.querySelectorAll('.wechat-copy-pill').forEach(btn => {
      btn.addEventListener('click', async () => {
        const val = btn.getAttribute('data-copy');
        await copyTextToClipboard(val);
        showToast(`Copied "${val}" to clipboard!`, 'success');
      });
    });
  }

  copyTextToClipboard('paasang1234');
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
  showToast('WeChat ID copied! Opening WeChat...', 'success');
  redirectToWeChat({});
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      // Fallback below
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  try {
    document.execCommand('copy');
  } catch (_) {}
  document.body.removeChild(textarea);
  return true;
}

// ===== Contact Form (WhatsApp & WeChat Channel Modal) =====
let pendingContact = null;

function openContactChannelModal(contact) {
  const modal = document.getElementById('contactChannelModal');
  if (!modal) {
    const whatsappUrl = `https://wa.me/9779851254855?text=${encodeURIComponent(contact.message)}`;
    openWhatsAppUrl(whatsappUrl);
    return;
  }

  const nameEl = document.getElementById('contactModalNameText');
  const emailEl = document.getElementById('contactModalEmailText');
  const phoneEl = document.getElementById('contactModalPhoneText');
  const subjectEl = document.getElementById('contactModalSubjectText');
  const messageEl = document.getElementById('contactModalMessageText');
  const wechatBox = document.getElementById('contactWechatConfirmBox');

  if (nameEl) nameEl.textContent = contact.name;
  if (emailEl) emailEl.textContent = contact.email;
  if (phoneEl) phoneEl.textContent = contact.phone || 'Not provided';
  if (subjectEl) subjectEl.textContent = contact.subject;
  if (messageEl) messageEl.textContent = contact.rawMessage;
  if (wechatBox) wechatBox.classList.add('hidden');

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeContactChannelModal() {
  const modal = document.getElementById('contactChannelModal');
  if (!modal) return;
  modal.classList.remove('active');
  document.body.style.overflow = '';
}

function initContactChannelModal() {
  const modal = document.getElementById('contactChannelModal');
  if (!modal) return;

  const closeBtn = document.getElementById('closeContactModal');
  const whatsappBtn = document.getElementById('contactViaWhatsappBtn');
  const wechatBtn = document.getElementById('contactViaWechatBtn');
  const copyMsgBtn = document.getElementById('copyContactWechatMsgBtn');
  const copyIdBtn = document.getElementById('copyContactWechatIdBtn');
  const smsFallbackBtn = document.getElementById('smsContactWechatFallbackBtn');
  const wechatBox = document.getElementById('contactWechatConfirmBox');

  if (closeBtn) {
    closeBtn.addEventListener('click', closeContactChannelModal);
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeContactChannelModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      closeContactChannelModal();
    }
  });

  if (whatsappBtn) {
    whatsappBtn.addEventListener('click', () => {
      if (!pendingContact) return;
      const whatsappUrl = `https://wa.me/9779851254855?text=${encodeURIComponent(pendingContact.message)}`;
      openWhatsAppUrl(whatsappUrl);
      showToast('Redirecting to WhatsApp...', 'success');
      closeContactChannelModal();
    });
  }

  if (wechatBtn) {
    wechatBtn.addEventListener('click', () => {
      if (!pendingContact) return;
      copyTextToClipboard(pendingContact.message);

      if (smsFallbackBtn) {
        smsFallbackBtn.href = `sms:9851254855?body=${encodeURIComponent(pendingContact.message)}`;
      }

      if (wechatBox) {
        wechatBox.classList.remove('hidden');
        setTimeout(() => {
          wechatBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 60);
      }

      showToast('Message copied! Opening WeChat...', 'success');
      redirectToWeChat({ message: pendingContact.message });
    });
  }

  if (copyMsgBtn) {
    copyMsgBtn.addEventListener('click', async () => {
      if (!pendingContact) return;
      await copyTextToClipboard(pendingContact.message);
      showToast('Message details copied! Paste in WeChat (9851254855 / paasang1234).', 'success');
    });
  }

  if (copyIdBtn) {
    copyIdBtn.addEventListener('click', async () => {
      await copyTextToClipboard('paasang1234');
      showToast('WeChat ID "paasang1234" copied!', 'success');
    });
  }
}

function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  initContactChannelModal();

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const formData = new FormData(form);
    if (formData.get('botcheck')) return;

    const name = (formData.get('name') || '').trim();
    const email = (formData.get('email') || '').trim();
    const phone = (formData.get('phone') || '').trim();
    const rawMessage = (formData.get('message') || '').trim();

    if (!name || !email || !rawMessage) {
      showToast('Please fill out all required fields.', 'warning');
      return;
    }

    const subjectSelect = document.getElementById('subject');
    const subject = subjectSelect && subjectSelect.selectedIndex >= 0
      ? subjectSelect.options[subjectSelect.selectedIndex].text
      : (formData.get('inquiry_type') || 'General Inquiry');

    let formattedMessage = `✉️ *New Contact Message*
━━━━━━━━━━━━━━
👤 *Name:* ${name}
📧 *Email:* ${email}`;

    if (phone) {
      formattedMessage += `\n📞 *Phone:* ${phone}`;
    }

    formattedMessage += `\n📌 *Subject:* ${subject}
💬 *Message:*
${rawMessage}
━━━━━━━━━━━━━━
_Sent from Zhangmu Tours Website_`;

    pendingContact = {
      name,
      email,
      phone,
      subject,
      rawMessage,
      message: formattedMessage
    };

    openContactChannelModal(pendingContact);
  });
}

// ===== Gallery Lightbox =====
function initGalleryLightbox() {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const galleryItems = document.querySelectorAll('.gallery-item');
  const closeBtn = document.getElementById('closeLightbox');
  const prevBtn = document.getElementById('prevImg');
  const nextBtn = document.getElementById('nextImg');

  if (!lightbox || !galleryItems.length) return;

  let currentIndex = 0;
  const images = [];

  galleryItems.forEach((item, index) => {
    const img = item.querySelector('img');
    const caption = item.getAttribute('data-caption') || '';
    images.push({ src: img.src, caption: caption });

    item.addEventListener('click', () => {
      currentIndex = index;
      openLightbox(currentIndex);
    });
  });

  function openLightbox(index) {
    lightboxImg.src = images[index].src;
    if (lightboxCaption) lightboxCaption.textContent = images[index].caption;
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (closeBtn) closeBtn.addEventListener('click', closeLightbox);

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      currentIndex = (currentIndex - 1 + images.length) % images.length;
      openLightbox(currentIndex);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      currentIndex = (currentIndex + 1) % images.length;
      openLightbox(currentIndex);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') { currentIndex = (currentIndex - 1 + images.length) % images.length; openLightbox(currentIndex); }
    if (e.key === 'ArrowRight') { currentIndex = (currentIndex + 1) % images.length; openLightbox(currentIndex); }
  });
}

// ===== Toast Notification =====
function showToast(message, type = 'info') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const icons = {
    success: 'fa-circle-check',
    error: 'fa-circle-xmark',
    warning: 'fa-triangle-exclamation',
    info: 'fa-circle-info'
  };

  const colors = {
    success: 'text-emerald-600',
    error: 'text-red-500',
    warning: 'text-amber-500',
    info: 'text-blue-500'
  };

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <i class="fa-solid ${icons[type] || icons.info} text-xl ${colors[type] || colors.info}"></i>
    <span class="text-stone-800 font-medium">${message}</span>
  `;

  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// ===== Route Price Update =====
function initRouteSelect() {
  const routeSelect = document.getElementById('route');
  const priceDisplay = document.getElementById('routePrice');
  const departureDisplay = document.getElementById('departureTime');

  if (!routeSelect) return;

  routeSelect.addEventListener('change', () => {
    const route = routeSelect.value;
    if (priceDisplay) {
      if (route === 'zhangmu-ktm') {
        priceDisplay.textContent = '¥95 RMB / person';
      } else if (route === 'ktm-zhangmu') {
        priceDisplay.textContent = '¥90 RMB / person';
      } else {
        priceDisplay.textContent = '-';
      }
    }

    if (departureDisplay) {
      if (route === 'zhangmu-ktm') {
        departureDisplay.textContent = '10:00 AM - 1:00 PM';
      } else if (route === 'ktm-zhangmu') {
        departureDisplay.textContent = '4:00 AM';
      } else {
        departureDisplay.textContent = '-';
      }
    }

    // Reset seat selection
    document.querySelectorAll('.seat-selected').forEach(s => s.classList.remove('seat-selected'));
    updateBookingSummary([]);
  });
}

// ===== Smooth Scroll for Anchor Links =====
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;

  const targetId = link.getAttribute('href');
  if (targetId === '#') return;

  const target = document.querySelector(targetId);
  if (target) {
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth' });
  }
});

// ===== Google Translate Language Switcher (EN <-> zh-CN) =====
const LANG_STORAGE_KEY = 'zhangmu_lang';

function getSavedLanguage() {
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'zh-CN' || stored === 'en') return stored;
  } catch (_) {}

  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if (match && match[1].includes('zh-CN')) return 'zh-CN';
  return 'en';
}

function setGoogleTransCookie(lang) {
  const val = lang === 'zh-CN' ? '/en/zh-CN' : '/en/en';
  if (lang === 'zh-CN') {
    document.cookie = `googtrans=${val}; path=/`;
    if (location.hostname && location.hostname.includes('.')) {
      document.cookie = `googtrans=${val}; path=/; domain=.${location.hostname}`;
    }
  } else {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/';
    if (location.hostname && location.hostname.includes('.')) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${location.hostname}`;
    }
  }
}

function updateLanguageButtons(lang) {
  const isZh = lang === 'zh-CN';
  document.querySelectorAll('.lang-toggle-btn').forEach(btn => {
    const label = btn.querySelector('.lang-label');
    if (isZh) {
      btn.classList.add('active-zh');
      btn.setAttribute('aria-label', 'Switch to English');
      if (label) label.textContent = 'EN';
    } else {
      btn.classList.remove('active-zh');
      btn.setAttribute('aria-label', '切换到中文');
      if (label) label.textContent = '中文';
    }
  });
}

window.googleTranslateElementInit = function () {
  if (window.google && window.google.translate && window.google.translate.TranslateElement) {
    new window.google.translate.TranslateElement({
      pageLanguage: 'en',
      includedLanguages: 'en,zh-CN',
      autoDisplay: false
    }, 'google_translate_element');
  }

  if (getSavedLanguage() === 'zh-CN') {
    applyGoogleTranslate('zh-CN', false);
  }
};

function initLanguageSwitcher() {
  const savedLang = getSavedLanguage();
  updateLanguageButtons(savedLang);

  if (savedLang === 'zh-CN') {
    setGoogleTransCookie('zh-CN');
  }

  if (!document.getElementById('google_translate_element')) {
    const wrapper = document.createElement('div');
    wrapper.className = 'gt-hidden-container';
    wrapper.innerHTML = '<div id="google_translate_element"></div>';
    document.body.appendChild(wrapper);
  }

  if (!document.getElementById('google-translate-script')) {
    const script = document.createElement('script');
    script.id = 'google-translate-script';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    script.onerror = () => {
      console.warn('Google Translate script could not be loaded.');
    };
    document.body.appendChild(script);
  }
}

function applyGoogleTranslate(targetLang, userTriggered = true) {
  if (targetLang === 'en') {
    // Try Google Translate's native banner restore button first
    const bannerIframe = document.querySelector('iframe.VIpgJd-ZVi9od-ORHb-OEVmcd, iframe.goog-te-banner-frame');
    if (bannerIframe) {
      try {
        const innerDoc = bannerIframe.contentDocument || bannerIframe.contentWindow.document;
        const restoreBtn = innerDoc.querySelector('button[id$=".restore"], .goog-close-link');
        if (restoreBtn) {
          restoreBtn.click();
          return;
        }
      } catch (_) {}
    }
  }

  let attempts = 0;
  const maxAttempts = 40;
  const timer = setInterval(() => {
    attempts++;
    const combo = document.querySelector('.goog-te-combo');
    if (combo) {
      clearInterval(timer);
      combo.value = targetLang === 'zh-CN' ? 'zh-CN' : 'en';
      combo.dispatchEvent(new Event('change', { bubbles: true }));

      if (targetLang === 'en') {
        setTimeout(() => {
          if (
            document.documentElement.classList.contains('translated-ltr') ||
            document.documentElement.classList.contains('translated-rtl')
          ) {
            setGoogleTransCookie('en');
            window.location.reload();
          }
        }, 350);
      }
    } else if (attempts >= maxAttempts) {
      clearInterval(timer);
      if (userTriggered) {
        if (targetLang === 'en') {
          window.location.reload();
        } else {
          showToast('Translation service unavailable offline. Please check internet connection.', 'warning');
        }
      }
    }
  }, 150);
}

function toggleLanguage() {
  const current = getSavedLanguage();
  const next = current === 'zh-CN' ? 'en' : 'zh-CN';

  try {
    localStorage.setItem(LANG_STORAGE_KEY, next);
  } catch (_) {}

  setGoogleTransCookie(next);
  updateLanguageButtons(next);
  applyGoogleTranslate(next, true);
}

