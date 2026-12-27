// ============================================
// BULLS HUB - Main JavaScript
// ============================================

document.addEventListener('DOMContentLoaded', function () {

    // ============================================
    // MOBILE NAVIGATION TOGGLE
    // ============================================
    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    const nav = document.querySelector('.nav');

    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', function () {
            nav.classList.toggle('active');

            // Toggle icon
            const icon = this.querySelector('span');
            if (icon) {
                icon.textContent = nav.classList.contains('active') ? '✕' : '☰';
            }
        });

        // Close menu when clicking nav links
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', function () {
                nav.classList.remove('active');
                const icon = mobileMenuToggle.querySelector('span');
                if (icon) {
                    icon.textContent = '☰';
                }
            });
        });
    }

    // ============================================
    // SMOOTH SCROLL FOR ANCHOR LINKS
    // ============================================
    const anchorLinks = document.querySelectorAll('a[href^="#"]');

    anchorLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            const href = this.getAttribute('href');

            // Skip if it's just "#"
            if (href === '#') {
                e.preventDefault();
                return;
            }

            const target = document.querySelector(href);

            if (target) {
                e.preventDefault();
                const headerOffset = 80;
                const elementPosition = target.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // ============================================
    // ACTIVE NAVIGATION HIGHLIGHT
    // ============================================
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinksAll = document.querySelectorAll('.nav-link');

    navLinksAll.forEach(link => {
        const linkPage = link.getAttribute('href');
        if (linkPage === currentPage || (currentPage === '' && linkPage === 'index.html')) {
            link.classList.add('active');
        }
    });

    // ============================================
    // THEME TOGGLE (DARK/LIGHT MODE)
    // ============================================
    const themeToggle = document.getElementById('theme-toggle');
    const body = document.body;
    const sunIcon = document.querySelector('.sun-icon');
    const moonIcon = document.querySelector('.moon-icon');

    // Check for saved theme in localStorage
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        body.setAttribute('data-theme', savedTheme);
        updateThemeIcons(savedTheme);
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', function () {
            const currentTheme = body.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

            body.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            updateThemeIcons(newTheme);
        });
    }

    function updateThemeIcons(theme) {
        if (theme === 'dark') {
            sunIcon.style.display = 'block';
            moonIcon.style.display = 'none';
        } else {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'block';
        }
    }

    // Initialize icons based on current theme
    updateThemeIcons(body.getAttribute('data-theme') || 'light');

    // ============================================
    // SCROLL ANIMATIONS
    // ============================================
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observe all cards and sections
    const animatedElements = document.querySelectorAll('.card, .course-card, .highlight-item, .trust-badge, .algo-feature-card');
    animatedElements.forEach(el => observer.observe(el));

    // ============================================
    // GOOGLE SHEETS LEAD SUBMISSION SYSTEM
    // ============================================
    const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby16l9KD0Y0bdaL4MhoCIA5IAqGT3UzAFo-ciFBUBMd5wjQ07psSwBTVDuwQ0lw-9Zl/exec';
    const LEAD_PROXY_URL = '/api/submit-lead';

    function normalizePhone(rawPhone) {
        const digits = String(rawPhone || '').replace(/\D/g, '');
        if (digits.length === 12 && digits.startsWith('91')) {
            return digits.slice(2);
        }
        if (digits.length === 11 && digits.startsWith('0')) {
            return digits.slice(1);
        }
        return digits;
    }

    function isValidIndianPhone(phone) {
        return /^[6-9]\d{9}$/.test(phone);
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function setFormStatus(statusEl, type, message, extraLink) {
        if (!statusEl) return;
        statusEl.className = `form-status-msg visible ${type}`;
        statusEl.textContent = message;
        if (extraLink && extraLink.href && extraLink.label) {
            const link = document.createElement('a');
            link.href = extraLink.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = extraLink.label;
            statusEl.appendChild(link);
        }
    }

    async function postLeadPayload(payload) {
        const canTryProxy = window.location.protocol === 'http:' || window.location.protocol === 'https:';

        if (canTryProxy) {
            try {
                const proxyRes = await fetch(LEAD_PROXY_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                // If server-side proxy is deployed (not 404/405 static hosting), use its response
                if (proxyRes.status !== 404 && proxyRes.status !== 405) {
                    const proxyJson = await proxyRes.json().catch(() => null);
                    if (!proxyRes.ok || !proxyJson || proxyJson.success !== true) {
                        throw new Error((proxyJson && (proxyJson.error || proxyJson.message)) || 'Unable to save enquiry. Please try again.');
                    }
                    return proxyJson;
                }
            } catch (proxyErr) {
                // Only fall back to direct Apps Script CORS fetch if proxy route does not exist
                if (proxyErr && proxyErr.name !== 'TypeError' && !String(proxyErr.message).includes('404')) {
                    throw proxyErr;
                }
            }
        }

        // Direct CORS POST to Google Apps Script (text/plain avoids OPTIONS preflight while sending JSON)
        const directRes = await fetch(APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'cors',
            redirect: 'follow',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8'
            },
            body: JSON.stringify(payload)
        });

        const rawText = await directRes.text();
        let data;
        try {
            data = JSON.parse(rawText);
        } catch (e) {
            throw new Error('Unexpected response from server. Please try again.');
        }

        if (!directRes.ok || !data || data.success !== true) {
            throw new Error((data && (data.error || data.message)) || 'Failed to save your enquiry. Please try again.');
        }

        return data;
    }

    async function submitLeadForm({ form, statusEl, buildPayload, loadingText, successMessage, onSuccess }) {
        if (!form || form.dataset.submitting === 'true') {
            return;
        }

        const validation = buildPayload(form);
        if (!validation.valid) {
            setFormStatus(statusEl, 'error', validation.error);
            if (validation.focusEl) {
                validation.focusEl.focus();
            }
            return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';

        form.dataset.submitting = 'true';
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span> ${loadingText || 'Submitting...'}`;
        }
        setFormStatus(statusEl, 'loading', 'Saving your details securely, please wait...');

        try {
            const result = await postLeadPayload(validation.payload);
            form.reset();

            let extraLink = null;
            if (typeof onSuccess === 'function') {
                extraLink = onSuccess(result, validation.payload) || null;
            }

            setFormStatus(statusEl, 'success', successMessage, extraLink);
        } catch (error) {
            setFormStatus(
                statusEl,
                'error',
                (error && error.message) || 'Network error while submitting. Your details are preserved—please try again.'
            );
        } finally {
            form.dataset.submitting = 'false';
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHtml;
            }
        }
    }

    // 1. Financial Consultation Form (index.html -> Leads)
    const consultationForm = document.getElementById('consultation-form');
    if (consultationForm) {
        consultationForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const statusEl = document.getElementById('consultation-form-status');

            submitLeadForm({
                form: this,
                statusEl,
                loadingText: 'Scheduling...',
                successMessage: 'Thank you! Your consultation request has been saved. Our financial expert will contact you shortly.',
                buildPayload: (formEl) => {
                    const nameInput = formEl.querySelector('input[name="name"]');
                    const phoneInput = formEl.querySelector('input[name="phone"]');
                    const ageInput = formEl.querySelector('input[name="age"]');
                    const incomeInput = formEl.querySelector('input[name="income"]');
                    const goalSelect = formEl.querySelector('select[name="goal"]');

                    const name = nameInput.value.trim();
                    const phone = normalizePhone(phoneInput.value);
                    const age = ageInput.value.trim();
                    const monthlyIncome = incomeInput.value.trim();
                    const financialGoal = goalSelect.value.trim();

                    if (!name) return { valid: false, error: 'Please enter your full name.', focusEl: nameInput };
                    if (!isValidIndianPhone(phone)) return { valid: false, error: 'Please enter a valid 10-digit mobile number.', focusEl: phoneInput };
                    if (!age || Number(age) < 18 || Number(age) > 100) return { valid: false, error: 'Please enter a valid age (18–100).', focusEl: ageInput };
                    if (!monthlyIncome) return { valid: false, error: 'Please enter your monthly income.', focusEl: incomeInput };
                    if (!financialGoal) return { valid: false, error: 'Please select your financial goal.', focusEl: goalSelect };

                    return {
                        valid: true,
                        payload: {
                            formType: 'consultation',
                            name,
                            phone,
                            age,
                            monthlyIncome,
                            financialGoal
                        }
                    };
                }
            });
        });
    }

    // 2. General Contact Form (contact.html -> Contact Enquiries + WhatsApp)
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const statusEl = document.getElementById('contact-form-status');

            submitLeadForm({
                form: this,
                statusEl,
                loadingText: 'Sending...',
                successMessage: 'Thank you! Your enquiry has been saved. Continuing to WhatsApp...',
                buildPayload: (formEl) => {
                    const nameInput = formEl.querySelector('input[name="name"]');
                    const emailInput = formEl.querySelector('input[name="email"]');
                    const phoneInput = formEl.querySelector('input[name="phone"]');
                    const courseSelect = formEl.querySelector('select[name="course"]');
                    const messageInput = formEl.querySelector('textarea[name="message"]');

                    const name = nameInput.value.trim();
                    const email = emailInput.value.trim();
                    const phone = normalizePhone(phoneInput.value);
                    const selectedOption = courseSelect && courseSelect.selectedIndex >= 0
                        ? courseSelect.options[courseSelect.selectedIndex]
                        : null;
                    const interestedIn = courseSelect && courseSelect.value
                        ? (selectedOption ? selectedOption.text.trim() : courseSelect.value)
                        : 'General Enquiry';
                    const message = messageInput.value.trim();

                    if (!name) return { valid: false, error: 'Please enter your full name.', focusEl: nameInput };
                    if (!isValidEmail(email)) return { valid: false, error: 'Please enter a valid email address.', focusEl: emailInput };
                    if (!isValidIndianPhone(phone)) return { valid: false, error: 'Please enter a valid 10-digit mobile number.', focusEl: phoneInput };
                    if (!message) return { valid: false, error: 'Please enter your message.', focusEl: messageInput };

                    return {
                        valid: true,
                        payload: {
                            formType: 'contact',
                            name,
                            email,
                            phone,
                            interestedIn,
                            message
                        }
                    };
                },
                onSuccess: (_result, payload) => {
                    const whatsappMessage = `*New Enquiry from Website*%0A%0A*Name:* ${encodeURIComponent(payload.name)}%0A*Email:* ${encodeURIComponent(payload.email)}%0A*Phone:* ${encodeURIComponent(payload.phone)}%0A*Interested In:* ${encodeURIComponent(payload.interestedIn)}%0A*Message:* ${encodeURIComponent(payload.message)}`;
                    const whatsappURL = `https://wa.me/919187110568?text=${whatsappMessage}`;
                    window.open(whatsappURL, '_blank', 'noopener');
                    return {
                        href: whatsappURL,
                        label: 'Open WhatsApp Chat →'
                    };
                }
            });
        });
    }

    // 3. Algo Trading Bot Registration Form (index.html -> Algo Bot Leads)
    const algoBotForm = document.getElementById('algo-bot-form');
    if (algoBotForm) {
        algoBotForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const statusEl = document.getElementById('algo-form-status');

            submitLeadForm({
                form: this,
                statusEl,
                loadingText: 'Registering...',
                successMessage: 'Thank you! Your interest in the BullsHub Algo Trading Bot has been registered. Our team will reach out shortly.',
                buildPayload: (formEl) => {
                    const nameInput = formEl.querySelector('input[name="name"]');
                    const phoneInput = formEl.querySelector('input[name="phone"]');
                    const emailInput = formEl.querySelector('input[name="email"]');
                    const messageInput = formEl.querySelector('textarea[name="message"]');

                    const name = nameInput.value.trim();
                    const phone = normalizePhone(phoneInput.value);
                    const email = emailInput.value.trim();
                    const message = messageInput.value.trim();

                    if (!name) return { valid: false, error: 'Please enter your full name.', focusEl: nameInput };
                    if (!isValidIndianPhone(phone)) return { valid: false, error: 'Please enter a valid 10-digit mobile number.', focusEl: phoneInput };
                    if (email && !isValidEmail(email)) return { valid: false, error: 'Please enter a valid email address or leave it blank.', focusEl: emailInput };

                    return {
                        valid: true,
                        payload: {
                            formType: 'algo',
                            name,
                            phone,
                            email,
                            message
                        }
                    };
                }
            });
        });
    }

    // ============================================
    // WHATSAPP FLOATING BUTTON
    // ============================================
    const whatsappFloat = document.querySelector('.whatsapp-float');

    if (whatsappFloat) {
        whatsappFloat.addEventListener('click', function () {
            const message = 'Hello! I am interested in Bulls Hub stock market courses. Please provide more information.';
            const whatsappURL = `https://wa.me/919187110568?text=${encodeURIComponent(message)}`;
            window.open(whatsappURL, '_blank');
        });
    }

    // ============================================
    // COURSE MODULE EXPAND/COLLAPSE (if needed)
    // ============================================
    const courseToggles = document.querySelectorAll('.course-toggle');

    courseToggles.forEach(toggle => {
        toggle.addEventListener('click', function () {
            const moduleList = this.nextElementSibling;
            if (moduleList) {
                moduleList.classList.toggle('hidden');
                this.textContent = moduleList.classList.contains('hidden') ? 'Show Modules ▼' : 'Hide Modules ▲';
            }
        });
    });

    // ============================================
    // HEADER SCROLL EFFECT
    // ============================================
    let lastScroll = 0;
    const header = document.querySelector('.header');

    window.addEventListener('scroll', function () {
        const currentScroll = window.pageYOffset;

        if (currentScroll > 100) {
            header.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
        } else {
            header.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
        }

        lastScroll = currentScroll;
    });

    // ============================================
    // PRICE ANIMATION ON SCROLL
    // ============================================
    const priceElements = document.querySelectorAll('.price-current');

    const priceObserver = new IntersectionObserver(function (entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.animation = 'pulse 0.5s ease';
                priceObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    priceElements.forEach(el => priceObserver.observe(el));

});

// ============================================
// HELPER FUNCTIONS
// ============================================

// WhatsApp link generator
function generateWhatsAppLink(phone, message) {
    const cleanPhone = phone.replace(/\D/g, '');
    const encodedMessage = encodeURIComponent(message);
    return `https://wa.me/91${cleanPhone}?text=${encodedMessage}`;
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    }).format(amount);
}

// ============================================
// PULSE ANIMATION (for prices)
// ============================================
const style = document.createElement('style');
style.textContent = `
  @keyframes pulse {
    0%, 100% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.05);
    }
  }
`;
document.head.appendChild(style);
