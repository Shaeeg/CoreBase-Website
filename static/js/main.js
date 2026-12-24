const CONTACT_API_URL = 'https://corebase-backend-3wgk.onrender.com/api/contact';
const TRACK_API_BASE = 'https://corebase-backend-3wgk.onrender.com';
const SUPPORTED_LANGS = ['az', 'en', 'ru', 'tr'];

document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // --- OS Theme Sync + Manual Dark/Light Toggle ---
    const themeMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const themeToggleBtns = document.querySelectorAll('.theme-toggle-btn');

    function getEffectiveTheme() {
        const attr = document.documentElement.getAttribute('data-theme');
        if (attr === 'dark' || attr === 'light') return attr;
        return themeMedia && themeMedia.matches ? 'dark' : 'light';
    }

    function syncThemeButtons() {
        const isDark = getEffectiveTheme() === 'dark';
        themeToggleBtns.forEach(btn => {
            btn.setAttribute('aria-pressed', String(isDark));
            btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        });
    }

    try {
        const savedTheme = localStorage.getItem('corebase_theme');
        if (savedTheme === 'dark' || savedTheme === 'light') {
            document.documentElement.setAttribute('data-theme', savedTheme);
        }
    } catch (error) {
        // localStorage unavailable — pure OS prefers-color-scheme applies
    }
    syncThemeButtons();

    themeToggleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const nextTheme = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', nextTheme);
            try {
                localStorage.setItem('corebase_theme', nextTheme);
            } catch (error) {
                // ignore storage errors
            }
            syncThemeButtons();
        });
    });

    if (themeMedia && themeMedia.addEventListener) {
        themeMedia.addEventListener('change', () => {
            let hasSaved = false;
            try {
                hasSaved = Boolean(localStorage.getItem('corebase_theme'));
            } catch (error) {
                hasSaved = false;
            }
            if (!hasSaved) {
                document.documentElement.removeAttribute('data-theme');
                syncThemeButtons();
            }
        });
    }

    // --- Analytics (anonymous — no PII, just a random id in localStorage) ---
    function getVisitorId() {
        try {
            let id = localStorage.getItem('corebase_vid');
            if (!id) {
                id = crypto.randomUUID();
                localStorage.setItem('corebase_vid', id);
            }
            return id;
        } catch (error) {
            return 'anon';
        }
    }

    function sendBeacon(path, payload) {
        const url = `${TRACK_API_BASE}${path}`;
        const body = JSON.stringify(payload);
        if (navigator.sendBeacon) {
            navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
        } else {
            fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
        }
    }

    function trackClick(name) {
        sendBeacon('/api/track/click', {
            name,
            path: window.location.pathname,
            visitor_id: getVisitorId()
        });
    }

    const pathLangMatch = window.location.pathname.match(/^\/(ru|tr)(?:\/|$)/i);
    const rawStaticLang = document.documentElement.dataset.staticLang || (pathLangMatch ? pathLangMatch[1] : '');
    const staticLang = rawStaticLang && SUPPORTED_LANGS.includes(rawStaticLang.toLowerCase())
        ? rawStaticLang.toLowerCase()
        : null;

    function resolveInitialLang() {
        const rawUrlLang = new URLSearchParams(window.location.search).get('lang');
        const urlLang = rawUrlLang ? rawUrlLang.toLowerCase() : null;
        if (urlLang && SUPPORTED_LANGS.includes(urlLang)) {
            return urlLang;
        }
        if (staticLang) {
            return staticLang;
        }
        try {
            const saved = localStorage.getItem('corebase_lang');
            if (saved && SUPPORTED_LANGS.includes(saved)) {
                return saved;
            }
        } catch (error) {
            // localStorage unavailable (e.g. private browsing / bot) — fall back to default
        }
        return 'az';
    }

    const initialLang = resolveInitialLang();

    sendBeacon('/api/track/pageview', {
        path: window.location.pathname,
        referrer: document.referrer,
        visitor_id: getVisitorId(),
        lang: initialLang
    });

    document.addEventListener('click', (e) => {
        const target = e.target.closest('a[href^="tel:"], a[href^="mailto:"], [data-track]');
        if (!target) return;
        const trackName = target.dataset.track
            || `${(target.getAttribute('href') || '').split(':')[0]}_click`;
        trackClick(trackName);
    });


    // --- Mobile Menu Toggle (with aria-expanded + Escape support) ---
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');

    if (mobileMenuBtn && mobileMenu) {
        const setMenuOpen = (isOpen) => {
            mobileMenu.classList.toggle('hidden', !isOpen);
            mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
        };

        mobileMenuBtn.addEventListener('click', () => {
            const isCurrentlyHidden = mobileMenu.classList.contains('hidden');
            setMenuOpen(isCurrentlyHidden);
        });

        const mobileLinks = mobileMenu.querySelectorAll('a');
        mobileLinks.forEach(link => {
            link.addEventListener('click', () => setMenuOpen(false));
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !mobileMenu.classList.contains('hidden')) {
                setMenuOpen(false);
                mobileMenuBtn.focus();
            }
        });
    }

    // --- Navbar Scroll Effect & Back-to-Top Button ---
    const navbar = document.querySelector('.navbar');
    const backToTopBtn = document.getElementById('backToTop');
    if (navbar || backToTopBtn) {
        const handleScroll = () => {
            const y = window.scrollY;
            if (navbar) {
                navbar.classList.toggle('scrolled', y > 40);
            }
            if (backToTopBtn) {
                backToTopBtn.classList.toggle('visible', y > 420);
            }
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();
    }

    if (backToTopBtn) {
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        });
    }

    // --- Active Nav Link Highlighting ---
    const navLinks = document.querySelectorAll('.nav-link');
    const isServiceSubpage = window.location.pathname.includes('/services/');
    const currentFile = window.location.pathname.split('/').pop() || 'index.html';
    navLinks.forEach(link => {
        const rawHref = link.getAttribute('href') || '';
        const cleanHref = rawHref.split('#')[0].split('?')[0].replace(/^\.\.\//, '') || 'index.html';
        if (isServiceSubpage && cleanHref === 'services.html') {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        } else if (!isServiceSubpage && cleanHref === currentFile) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }
    });


    // --- Scroll-Driven Animations (Intersection Observer) ---
    const animatedElements = document.querySelectorAll('.animate-on-scroll, .animate-slide-left, .animate-slide-right, .animate-scale-in');

    if (animatedElements.length > 0) {
        if (prefersReducedMotion || !('IntersectionObserver' in window)) {
            animatedElements.forEach(el => el.classList.add('visible'));
        } else {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        observer.unobserve(entry.target);
                    }
                });
            }, {
                threshold: 0.08,
                rootMargin: '0px 0px -30px 0px'
            });

            animatedElements.forEach(el => observer.observe(el));
        }
    }


    // --- Stats Counter Animation ---
    const statNumbers = document.querySelectorAll('.stat-number[data-target]');

    if (statNumbers.length > 0) {
        let statsAnimated = false;

        const setFinalStats = () => {
            statNumbers.forEach(stat => {
                const target = parseInt(stat.dataset.target, 10);
                const suffix = stat.dataset.suffix !== undefined ? stat.dataset.suffix : '+';
                stat.textContent = target.toLocaleString() + suffix;
            });
        };

        const animateCounters = () => {
            if (statsAnimated) return;
            statsAnimated = true;

            if (prefersReducedMotion) {
                setFinalStats();
                return;
            }

            statNumbers.forEach(stat => {
                const target = parseInt(stat.dataset.target, 10);
                const suffix = stat.dataset.suffix !== undefined ? stat.dataset.suffix : '+';
                const duration = 1600;
                const startTime = performance.now();

                const updateCounter = (currentTime) => {
                    const elapsed = currentTime - startTime;
                    const progress = Math.min(elapsed / duration, 1);
                    const eased = 1 - Math.pow(1 - progress, 3);
                    const current = Math.round(eased * target);

                    stat.textContent = current.toLocaleString() + suffix;

                    if (progress < 1) {
                        requestAnimationFrame(updateCounter);
                    }
                };

                requestAnimationFrame(updateCounter);
            });
        };

        const statsSection = document.getElementById('statsSection');
        if (statsSection && 'IntersectionObserver' in window && !prefersReducedMotion) {
            const statsObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        animateCounters();
                        statsObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.3 });

            statsObserver.observe(statsSection);
        } else {
            setFinalStats();
        }
    }


    // --- Typed Text Effect ---
    const typedTextEl = document.getElementById('typedText');

    if (typedTextEl) {
        const wordsByLang = {
            en: ['Odoo ERP & CRM', 'Web & Mobile Apps', 'Cybersecurity', 'Cloud & DevOps', 'AI Automation', 'Data & BI'],
            az: ['Odoo ERP və CRM', 'Veb və Mobil Tətbiqlər', 'Kibertəhlükəsizlik', 'Bulud və DevOps', 'Süni İntellekt', 'Data və BI'],
            ru: ['Odoo ERP и CRM', 'Веб и мобильные приложения', 'Кибербезопасность', 'Облако и DevOps', 'AI-автоматизация', 'Аналитика и BI'],
            tr: ['Odoo ERP ve CRM', 'Web ve Mobil Uygulamalar', 'Siber Güvenlik', 'Bulut ve DevOps', 'Yapay Zeka Otomasyonu', 'Veri ve BI']
        };
        let wordIndex = 0;
        let charIndex = 0;
        let isDeleting = false;
        let currentWords = wordsByLang[initialLang] || wordsByLang.az;

        if (prefersReducedMotion) {
            typedTextEl.textContent = currentWords[0];
        } else {
            const type = () => {
                const currentWord = currentWords[wordIndex];

                if (isDeleting) {
                    charIndex--;
                    typedTextEl.textContent = currentWord.substring(0, charIndex);
                } else {
                    charIndex++;
                    typedTextEl.textContent = currentWord.substring(0, charIndex);
                }

                let typeSpeed = isDeleting ? 40 : 80;

                if (!isDeleting && charIndex === currentWord.length) {
                    typeSpeed = 2000;
                    isDeleting = true;
                } else if (isDeleting && charIndex === 0) {
                    isDeleting = false;
                    wordIndex = (wordIndex + 1) % currentWords.length;
                    typeSpeed = 300;
                }

                setTimeout(type, typeSpeed);
            };

            setTimeout(type, 800);
        }

        window.updateTypedWords = (lang) => {
            currentWords = wordsByLang[lang] || wordsByLang.az;
            wordIndex = 0;
            charIndex = 0;
            isDeleting = false;
            if (prefersReducedMotion) {
                typedTextEl.textContent = currentWords[0];
            }
        };
    }


    // --- Hero Floating Particles ---
    const particlesContainer = document.getElementById('heroParticles');

    if (particlesContainer && !prefersReducedMotion) {
        const particleCount = 24;
        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.classList.add('hero-particle');
            particle.style.left = Math.random() * 100 + '%';
            particle.style.top = (60 + Math.random() * 40) + '%';
            particle.style.animationDuration = (6 + Math.random() * 8) + 's';
            particle.style.animationDelay = Math.random() * 6 + 's';
            particle.style.width = (2 + Math.random() * 4) + 'px';
            particle.style.height = particle.style.width;
            particlesContainer.appendChild(particle);
        }
    }


    // --- Services Hub Filtering & Search (services.html) ---
    const filterButtons = document.querySelectorAll('.filter-pill[data-filter]');
    const serviceCards = document.querySelectorAll('.service-category-card');
    const searchInput = document.getElementById('serviceSearch');
    const noResultsEl = document.getElementById('noServiceResults');
    const resultCountEl = document.getElementById('serviceResultCount');
    let activeFilter = 'all';

    function applyServiceFilters() {
        if (serviceCards.length === 0) return;
        const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
        let visibleCount = 0;

        serviceCards.forEach(card => {
            const group = card.dataset.group || '';
            const matchesGroup = activeFilter === 'all' || group === activeFilter;
            const searchableText = (card.textContent + ' ' + (card.dataset.keywords || '')).toLowerCase();
            const matchesQuery = !query || searchableText.includes(query);
            const show = matchesGroup && matchesQuery;

            card.classList.toggle('hidden', !show);
            if (show) {
                card.classList.add('visible');
                visibleCount++;
            }
        });

        if (resultCountEl) {
            resultCountEl.textContent = `${visibleCount} / ${serviceCards.length}`;
        }

        if (noResultsEl) {
            noResultsEl.classList.toggle('hidden', visibleCount > 0);
        }
    }

    if (filterButtons.length > 0) {
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                activeFilter = btn.dataset.filter || 'all';
                filterButtons.forEach(b => {
                    const isActive = b === btn;
                    b.classList.toggle('active', isActive);
                    b.setAttribute('aria-pressed', String(isActive));
                });
                applyServiceFilters();
            });
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', applyServiceFilters);
    }


    // --- Localization (i18n) ---
    const langSwitcher = document.getElementById('langSwitcher');
    const langSwitcherMobile = document.getElementById('langSwitcherMobile');
    const rootPrefix = document.documentElement.dataset.root !== undefined
        ? document.documentElement.dataset.root
        : (/^\/(ru|tr|services)\//i.test(window.location.pathname) ? '../' : '');
    let activeTranslations = {};

    let currentLang = initialLang;
    document.documentElement.lang = currentLang;
    if (langSwitcher) langSwitcher.value = currentLang;
    if (langSwitcherMobile) langSwitcherMobile.value = currentLang;

    async function loadTranslations(lang) {
        if (!SUPPORTED_LANGS.includes(lang)) {
            lang = 'az';
        }
        try {
            const response = await fetch(`${rootPrefix}static/translations/${lang}.json`);
            if (!response.ok) throw new Error('Network response was not ok');
            const translations = await response.json();
            activeTranslations = translations;

            document.querySelectorAll('[data-i18n]').forEach(el => {
                const key = el.getAttribute('data-i18n');
                if (translations[key]) {
                    el.textContent = translations[key];
                }
            });

            document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
                const key = el.getAttribute('data-i18n-placeholder');
                if (translations[key]) {
                    el.setAttribute('placeholder', translations[key]);
                }
            });

            const titleKey = document.documentElement.dataset.i18nTitle;
            if (titleKey && translations[titleKey]) {
                document.title = translations[titleKey];
            }

            const metaDescEl = document.querySelector('meta[name="description"][data-i18n-meta]');
            if (metaDescEl) {
                const metaKey = metaDescEl.getAttribute('data-i18n-meta');
                if (translations[metaKey]) {
                    metaDescEl.setAttribute('content', translations[metaKey]);
                }
            }

            document.documentElement.lang = lang;
            currentLang = lang;
            try {
                localStorage.setItem('corebase_lang', lang);
            } catch (error) {
                // localStorage unavailable (e.g. private browsing) — language just won't persist
            }

            if (langSwitcher) langSwitcher.value = lang;
            if (langSwitcherMobile) langSwitcherMobile.value = lang;

            if (window.updateTypedWords) {
                window.updateTypedWords(lang);
            }

            applyServiceFilters();

        } catch (error) {
            console.error('Error loading translations:', error);
        }
    }

    if (staticLang && currentLang === staticLang) {
        // Page HTML is already statically rendered in this language — avoid redundant fetch/overwrite
        try {
            localStorage.setItem('corebase_lang', currentLang);
        } catch (error) {
            // localStorage unavailable — ignore
        }
    } else {
        loadTranslations(currentLang);
    }

    const handleLangChange = (e) => {
        loadTranslations(e.target.value);
    };

    if (langSwitcher) langSwitcher.addEventListener('change', handleLangChange);
    if (langSwitcherMobile) langSwitcherMobile.addEventListener('change', handleLangChange);


    // --- Contact Form Submission ---
    const contactForm = document.getElementById('contactForm');
    const formSuccess = document.getElementById('formSuccess');
    const formError = document.getElementById('formError');

    if (contactForm && formSuccess) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (formError) formError.classList.add('hidden');
            formSuccess.classList.add('hidden');

            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const originalContent = submitBtn.innerHTML;
            const sendingText = activeTranslations.contact_sending || 'Sending...';

            // Loading state
            submitBtn.innerHTML = `<svg class="animate-spin w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg> ${sendingText}`;
            submitBtn.disabled = true;

            const formData = {
                name: document.getElementById('name').value,
                company: document.getElementById('company').value,
                phone: document.getElementById('phone').value,
                website: document.getElementById('website').value // honeypot, left empty by real users
            };

            try {
                const response = await fetch(CONTACT_API_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });

                const result = await response.json().catch(() => ({}));

                if (response.ok && result.success) {
                    formSuccess.classList.remove('hidden');
                    contactForm.reset();
                    trackClick('contact_form_submit_success');
                    try {
                        window.dataLayer = window.dataLayer || [];
                        window.dataLayer.push({ event: 'contact_form_success' });
                    } catch (dlError) {
                        // GTM blocked or dataLayer unavailable — ignore safely
                    }
                    try {
                        if (typeof window.gtag === 'function') {
                            window.gtag('event', 'conversion', {
                                'send_to': 'AW-18567471707/--xCCJq_4rUdENvE1JVF',
                                'value': 1.0,
                                'currency': 'USD'
                            });
                        }
                    } catch (gtagError) {
                        // gtag blocked or unavailable — ignore safely
                    }

                    setTimeout(() => {
                        formSuccess.classList.add('hidden');
                    }, 6000);
                } else {
                    throw new Error(result.error || 'Form submission failed');
                }

            } catch (error) {
                console.error('Error submitting form:', error);
                trackClick('contact_form_submit_error');
                if (formError) {
                    formError.classList.remove('hidden');
                } else {
                    alert(activeTranslations.contact_error || 'There was an error submitting the form. Please try again.');
                }
            } finally {
                submitBtn.innerHTML = originalContent;
                submitBtn.disabled = false;
            }
        });
    }
});
