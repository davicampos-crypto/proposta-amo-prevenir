/* =========================================================================
   AMO PREVENIR — CLÍNICA DE VACINAÇÃO · UBERABA/MG
   Interações: menu mobile, header sticky, reveal on scroll, contadores,
   linha do tempo scroll-driven, filtro de vacinas, tilt 3D e formulário.
   Sem dependências externas. Anima apenas transform/opacity.
   ========================================================================= */
(function () {
  'use strict';

  var WHATSAPP = '553433343500';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  var supportsIO = 'IntersectionObserver' in window;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------------------------------------------------------------------
     1. ANO CORRENTE NO RODAPÉ
     --------------------------------------------------------------------- */
  var anoEl = $('#ano');
  if (anoEl) { anoEl.textContent = String(new Date().getFullYear()); }

  /* ---------------------------------------------------------------------
     2. MENU MOBILE
     --------------------------------------------------------------------- */
  var toggle = $('#menu-toggle');
  var painel = $('#menu-mobile');
  var backdrop = $('#menu-backdrop');
  var menuAberto = false;

  function abrirMenu() {
    if (!painel || !backdrop || !toggle || menuAberto) { return; }
    menuAberto = true;
    painel.hidden = false;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Fechar menu de navegação');
    requestAnimationFrame(function () {
      painel.classList.add('is-open');
      backdrop.classList.add('is-open');
    });
    var primeiro = $('a', painel);
    if (primeiro) { primeiro.focus({ preventScroll: true }); }
  }

  function fecharMenu(devolverFoco) {
    if (!painel || !backdrop || !toggle || !menuAberto) { return; }
    menuAberto = false;
    painel.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    document.body.style.overflow = '';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menu de navegação');
    var espera = reduceMotion.matches ? 0 : 380;
    window.setTimeout(function () {
      if (!menuAberto) { painel.hidden = true; backdrop.hidden = true; }
    }, espera);
    if (devolverFoco) { toggle.focus({ preventScroll: true }); }
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      if (menuAberto) { fecharMenu(true); } else { abrirMenu(); }
    });
  }
  if (backdrop) { backdrop.addEventListener('click', function () { fecharMenu(true); }); }
  if (painel) {
    $$('a', painel).forEach(function (a) {
      a.addEventListener('click', function () { fecharMenu(false); });
    });
    painel.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !menuAberto) { return; }
      var focaveis = $$('a, button', painel).filter(function (el) { return el.offsetParent !== null; });
      if (!focaveis.length) { return; }
      var primeiro = focaveis[0];
      var ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuAberto) { fecharMenu(true); }
  });

  /* ---------------------------------------------------------------------
     3. HEADER CONDENSA AO ROLAR (IntersectionObserver na sentinela)
     --------------------------------------------------------------------- */
  var header = $('#header');
  var sentinela = $('#topo-sentinela');
  if (header && sentinela && supportsIO) {
    new IntersectionObserver(function (entries) {
      header.classList.toggle('is-stuck', !entries[0].isIntersecting);
    }, { threshold: 0 }).observe(sentinela);
  }

  /* ---------------------------------------------------------------------
     4. ANIMAÇÃO A3 — REVEAL AO ROLAR, COM STAGGER
     --------------------------------------------------------------------- */
  var reveals = $$('.reveal');
  if (!supportsIO || reduceMotion.matches) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var obsReveal = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { obsReveal.observe(el); });
  }

  /* ---------------------------------------------------------------------
     5. ANIMAÇÃO A4 — CONTADORES NUMÉRICOS
     --------------------------------------------------------------------- */
  var counters = $$('.counter');

  function formatar(n, prefixo) {
    return (prefixo || '') + n.toLocaleString('pt-BR');
  }

  function rodarContador(el) {
    var alvo = parseInt(el.getAttribute('data-to'), 10) || 0;
    var prefixo = el.getAttribute('data-prefix') || '';
    if (reduceMotion.matches) { el.textContent = formatar(alvo, prefixo); return; }
    var duracao = 1600;
    var inicio = null;
    function passo(ts) {
      if (inicio === null) { inicio = ts; }
      var p = Math.min((ts - inicio) / duracao, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatar(Math.round(alvo * eased), prefixo);
      if (p < 1) { requestAnimationFrame(passo); }
      else { el.textContent = formatar(alvo, prefixo); }
    }
    requestAnimationFrame(passo);
  }

  if (counters.length) {
    if (!supportsIO || reduceMotion.matches) {
      counters.forEach(function (el) {
        el.textContent = formatar(parseInt(el.getAttribute('data-to'), 10) || 0, el.getAttribute('data-prefix') || '');
      });
    } else {
      var obsCount = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { rodarContador(entry.target); obs.unobserve(entry.target); }
        });
      }, { threshold: 0.5 });
      counters.forEach(function (el) { obsCount.observe(el); });
    }
  }

  /* ---------------------------------------------------------------------
     6. ANIMAÇÃO A6 — LINHA DO TEMPO DIRIGIDA PELA ROLAGEM
     --------------------------------------------------------------------- */
  var tlWrap = $('#timeline');
  var tlFill = $('#timeline-fill');
  var tlItems = $$('.tl-item');

  if (tlWrap && tlFill && !reduceMotion.matches) {
    var ticking = false;

    function pintarTimeline() {
      var rect = tlWrap.getBoundingClientRect();
      var alvoY = window.innerHeight * 0.62;
      var progresso = (alvoY - rect.top) / rect.height;
      progresso = Math.max(0, Math.min(1, progresso));
      tlFill.style.transform = 'scaleY(' + progresso.toFixed(4) + ')';

      var alcance = rect.top + rect.height * progresso;
      tlItems.forEach(function (item) {
        var r = item.getBoundingClientRect();
        item.classList.toggle('is-lit', r.top <= alcance + 12);
      });
      ticking = false;
    }

    function agendar() {
      if (!ticking) { ticking = true; requestAnimationFrame(pintarTimeline); }
    }

    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar, { passive: true });
    agendar();
  } else if (tlItems.length) {
    tlItems.forEach(function (item) { item.classList.add('is-lit'); });
  }

  /* ---------------------------------------------------------------------
     7. ANIMAÇÃO A7 — TILT 3D NOS CARDS DE CALENDÁRIO
     --------------------------------------------------------------------- */
  if (fineHover.matches && !reduceMotion.matches) {
    $$('.tilt').forEach(function (card) {
      var raf = null;
      var alvoX = 0, alvoY = 0;

      function aplicar() {
        raf = null;
        card.style.transform = 'perspective(900px) rotateX(' + alvoY.toFixed(2) + 'deg) rotateY(' + alvoX.toFixed(2) + 'deg) translate3d(0,-8px,0)';
      }

      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        alvoX = px * 14;
        alvoY = -py * 14;
        if (raf === null) { raf = requestAnimationFrame(aplicar); }
      });

      card.addEventListener('pointerleave', function () {
        if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
        card.style.transform = '';
      });
    });
  }

  /* ---------------------------------------------------------------------
     8. FILTRO DAS 27 VACINAS
     --------------------------------------------------------------------- */
  var chips = $$('.chip[data-filter]');
  var vaxItems = $$('.vax');
  var status = $('#filtro-status');
  var listaVacinas = $('#lista-vacinas');
  var vazio = null;

  var rotulos = {
    todas: 'todas as 27 vacinas',
    criancas: 'crianças',
    adolescentes: 'adolescentes',
    gestantes: 'gestantes',
    adultos: 'adultos',
    idosos: 'idosos',
    especiais: 'pacientes especiais'
  };

  function garantirVazio() {
    if (vazio || !listaVacinas) { return vazio; }
    vazio = document.createElement('li');
    vazio.className = 'vaccines__empty';
    vazio.hidden = true;
    listaVacinas.appendChild(vazio);
    return vazio;
  }

  function aplicarFiltro(filtro) {
    var visiveis = 0;
    vaxItems.forEach(function (item) {
      var tracks = (item.getAttribute('data-tracks') || '').split(/\s+/);
      var mostrar = filtro === 'todas' || tracks.indexOf(filtro) !== -1;
      item.classList.toggle('is-hidden', !mostrar);
      if (mostrar) { visiveis++; }
    });

    chips.forEach(function (c) {
      c.setAttribute('aria-pressed', c.getAttribute('data-filter') === filtro ? 'true' : 'false');
    });

    var caixa = garantirVazio();
    if (caixa) {
      if (visiveis === 0) {
        caixa.hidden = false;
        caixa.textContent = 'Ainda não temos essa informação publicada. Fale com a gente no WhatsApp (34) 3334-3500 e a consultoria vacinal gratuita resolve.';
      } else {
        caixa.hidden = true;
      }
    }

    if (status) {
      if (filtro === 'todas') {
        status.textContent = 'Mostrando as 27 vacinas.';
      } else {
        status.textContent = 'Mostrando ' + visiveis + (visiveis === 1 ? ' vacina indicada para ' : ' vacinas indicadas para ') + rotulos[filtro] + '.';
      }
    }
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      aplicarFiltro(chip.getAttribute('data-filter'));
    });
  });

  /* Cards de calendário levam à lista já filtrada */
  $$('.track-card__go[data-track]').forEach(function (botao) {
    botao.addEventListener('click', function () {
      var trilha = botao.getAttribute('data-track');
      aplicarFiltro(trilha);
      var destino = document.getElementById('vacinas');
      if (destino) {
        destino.scrollIntoView({
          behavior: reduceMotion.matches ? 'auto' : 'smooth',
          block: 'start'
        });
      }
      var chipAlvo = document.querySelector('.chip[data-filter="' + trilha + '"]');
      if (chipAlvo) {
        window.setTimeout(function () { chipAlvo.focus({ preventScroll: true }); }, reduceMotion.matches ? 0 : 700);
      }
    });
  });

  /* ---------------------------------------------------------------------
     9. FORMULÁRIO DE CONTATO — VALIDAÇÃO + WHATSAPP
     --------------------------------------------------------------------- */
  var form = $('#form-contato');

  if (form) {
    var feedback = $('#form-feedback');

    var regras = [
      { id: 'f-nome', erro: 'e-nome', teste: function (v) { return v.trim().length >= 3 && v.trim().indexOf(' ') > 0; } },
      { id: 'f-email', erro: 'e-email', teste: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); } },
      { id: 'f-tel', erro: 'e-tel', teste: function (v) { return v.replace(/\D/g, '').length >= 10; } },
      { id: 'f-servico', erro: 'e-servico', teste: function (v) { return v !== ''; } },
      { id: 'f-msg', erro: 'e-msg', teste: function (v) { return v.trim().length >= 10; } }
    ];

    function validarCampo(regra) {
      var campo = document.getElementById(regra.id);
      var erro = document.getElementById(regra.erro);
      if (!campo) { return true; }
      var ok = regra.teste(campo.value);
      var wrapper = campo.closest('.field');
      if (wrapper) { wrapper.classList.toggle('is-invalid', !ok); }
      if (erro) { erro.hidden = ok; }
      campo.setAttribute('aria-invalid', ok ? 'false' : 'true');
      return ok;
    }

    regras.forEach(function (regra) {
      var campo = document.getElementById(regra.id);
      if (!campo) { return; }
      campo.addEventListener('blur', function () { validarCampo(regra); });
      campo.addEventListener('input', function () {
        var wrapper = campo.closest('.field');
        if (wrapper && wrapper.classList.contains('is-invalid')) { validarCampo(regra); }
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var valido = true;
      var primeiroErro = null;

      regras.forEach(function (regra) {
        var ok = validarCampo(regra);
        if (!ok && !primeiroErro) { primeiroErro = document.getElementById(regra.id); }
        valido = valido && ok;
      });

      if (!valido) {
        if (feedback) {
          feedback.hidden = false;
          feedback.classList.add('is-error');
          feedback.textContent = 'Confira os campos destacados antes de enviar.';
        }
        if (primeiroErro) { primeiroErro.focus({ preventScroll: false }); }
        return;
      }

      var nome = document.getElementById('f-nome').value.trim();
      var email = document.getElementById('f-email').value.trim();
      var tel = document.getElementById('f-tel').value.trim();
      var servico = document.getElementById('f-servico').value;
      var msg = document.getElementById('f-msg').value.trim();

      var texto =
        'Olá, Amo Prevenir!\n\n' +
        'Nome: ' + nome + '\n' +
        'E-mail: ' + email + '\n' +
        'Telefone/WhatsApp: ' + tel + '\n' +
        'Assunto: ' + servico + '\n\n' +
        msg;

      var url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto);

      if (feedback) {
        feedback.hidden = false;
        feedback.classList.remove('is-error');
        feedback.textContent = 'Tudo certo, ' + nome.split(' ')[0] + '! Estamos abrindo o WhatsApp da clínica com a sua mensagem pronta. Se não abrir, ligue para (34) 3334-3500.';
      }

      var janela = window.open(url, '_blank', 'noopener');
      if (!janela) { window.location.href = url; }

      form.reset();
      $$('.field', form).forEach(function (f) { f.classList.remove('is-invalid'); });
      $$('.err', form).forEach(function (s) { s.hidden = true; });
    });
  }

  /* ---------------------------------------------------------------------
     10. ROLAGEM SUAVE PARA ÂNCORAS INTERNAS
     --------------------------------------------------------------------- */
  $$('a[href^="#"]').forEach(function (link) {
    var href = link.getAttribute('href');
    if (!href || href === '#') { return; }
    link.addEventListener('click', function (e) {
      var destino = document.querySelector(href);
      if (!destino) { return; }
      e.preventDefault();
      destino.scrollIntoView({
        behavior: reduceMotion.matches ? 'auto' : 'smooth',
        block: 'start'
      });
      if (history.replaceState) { history.replaceState(null, '', href); }
    });
  });
})();
