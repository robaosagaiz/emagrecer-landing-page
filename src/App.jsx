import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Check,
  ChevronRight,
  ClipboardCheck,
  Dna,
  HeartPulse,
  Instagram,
  LineChart,
  MapPin,
  Menu,
  MessageCircle,
  Microscope,
  Quote,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRoundCheck,
  Utensils,
  X,
} from 'lucide-react';
import CookieConsent from './components/CookieConsent';
import HawthorneMotionShowcase from './components/HawthorneMotionShowcase';
import LolaChat from './components/LolaChat';
import { trackEvent } from './lib/analytics';
import { captureAttribution } from './lib/attribution';
import './App.css';

const NAV_ITEMS = [
  { href: '#consulta', label: 'A consulta' },
  { href: '#equipe', label: 'Equipe' },
  { href: '#acompanhamento', label: 'Acompanhamento' },
  { href: '#duvidas', label: 'Dúvidas' },
];

const WHATSAPP_NUMBER = '5527999684359';
const WHATSAPP_DIRECT_MESSAGE = 'Olá! Gostaria de saber mais informações sobre o protocolo de emagrecimento.';

const FAQS = [
  {
    question: 'Como funciona a Consulta Integrada Chamon?',
    answer: 'É uma consulta completa, com cerca de 2 horas, que conecta avaliação médica e nutricional. Antes do encontro, você recebe questionários e orientações sobre exames. No dia, a equipe avalia história clínica, sintomas, alimentação, pressão, exames e composição corporal para construir prescrição médica, quando necessária, e plano alimentar estruturado.',
  },
  {
    question: 'A consulta é com o Dr. Robson e a Clara juntos?',
    answer: 'Sim. O objetivo da consulta integrada é evitar recomendações desconectadas. Medicina e nutrição analisam o mesmo contexto e constroem uma estratégia única com você.',
  },
  {
    question: 'Preciso já estar usando medicação para emagrecer?',
    answer: 'Não. Medicação é apenas uma possibilidade clínica e só entra quando existe indicação. A consulta organiza o diagnóstico, os riscos, a alimentação e a estratégia antes de qualquer decisão individual.',
  },
  {
    question: 'Já uso uma caneta. Posso fazer acompanhamento?',
    answer: 'Sim. A consulta pode organizar exames, alimentação, composição corporal, segurança e preservação de massa magra. A Lola não orienta doses ou mudanças de medicamento; essas decisões pertencem à consulta médica.',
  },
  {
    question: 'A consulta é particular? Posso pedir reembolso?',
    answer: 'O atendimento é particular porque reúne uma consulta médica e nutricional longa e integrada. Dependendo do seu convênio, pode haver solicitação de reembolso, e os exames necessários podem ser feitos pelo plano.',
  },
  {
    question: 'Existe acompanhamento depois da consulta?',
    answer: 'Sim, quando houver indicação. O acompanhamento pode reunir consultas seriadas, grupo privado de WhatsApp com a equipe, coleta de dados pela Lola, registro de alimentação, calorias e proteínas e um aplicativo com sua evolução. O formato é definido depois da consulta.',
  },
  {
    question: 'Há atendimento à distância?',
    answer: 'A disponibilidade e a adequação dependem da etapa da jornada e do caso. A Lola identifica sua cidade e a equipe confirma a opção correta sem prometer um formato antes da avaliação.',
  },
  {
    question: 'O que a Lola pode responder?',
    answer: 'A Lola explica a consulta, o modelo de acompanhamento, valores no momento certo do atendimento e os próximos passos. Ela não diagnostica, não prescreve, não ajusta dose e não substitui atendimento de urgência.',
  },
  {
    question: 'Meus dados ficam protegidos no chat?',
    answer: 'O chat pede apenas os dados necessários para continuar o atendimento e solicita sua autorização antes do cadastro. O conteúdo clínico da conversa não é enviado a Google, Meta ou outras plataformas de publicidade.',
  },
];

function App() {
  const [chatOpen, setChatOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    captureAttribution();
    trackEvent('landing_ready', { page_variant: 'redesign_premium_lola' });
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    fetch('/api/lola/config', { credentials: 'same-origin' })
      .then((response) => response.ok ? response.json() : null)
      .then((config) => setPreviewMode(Boolean(config?.preview_mode)))
      .catch(() => {});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function openLola(placement) {
    trackEvent('cta_click', { placement, destination: 'lola_chat' });
    setChatOpen(true);
    setMenuOpen(false);
  }

  function changeLolaState(nextOpen) {
    setChatOpen(nextOpen);
    if (nextOpen) setMenuOpen(false);
  }

  function openDirectWhatsapp(placement) {
    trackEvent('cta_click', { placement, destination: 'whatsapp_direct' });
    const message = encodeURIComponent(WHATSAPP_DIRECT_MESSAGE);
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, '_blank', 'noopener,noreferrer');
    setMenuOpen(false);
  }

  function scrollTo(href, placement = 'navigation') {
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    setMenuOpen(false);
    trackEvent('navigation_click', { placement, target: href.replace('#', '') });
  }

  return (
    <div className="site-shell">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>

      {previewMode && <div className="preview-banner" role="status">Ambiente de demonstração — use dados fictícios</div>}

      <header className={`site-header ${scrolled ? 'site-header--scrolled' : ''} ${previewMode ? 'site-header--preview' : ''}`}>
        <div className="container site-header__inner">
          <a className="brand" href="#topo" onClick={() => scrollTo('#topo', 'brand')} aria-label="Dr. Chamon — início">
            <img src="/brand/chamon-logo.png" alt="Dr. Chamon Cardiologia Clínica" />
          </a>

          <nav className="desktop-nav" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} onClick={(event) => { event.preventDefault(); scrollTo(item.href); }}>
                {item.label}
              </a>
            ))}
          </nav>

          <button className="button button--primary header-cta" onClick={() => openLola('header')}>
            Conversar com a Lola <ArrowRight size={17} />
          </button>

          <button className="menu-button" onClick={() => setMenuOpen((current) => !current)} aria-expanded={menuOpen} aria-label="Abrir menu">
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {menuOpen && (
          <nav className="mobile-nav" aria-label="Navegação mobile">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} onClick={(event) => { event.preventDefault(); scrollTo(item.href, 'mobile_navigation'); }}>
                {item.label}<ChevronRight size={17} />
              </a>
            ))}
            <button className="button button--whatsapp button--full" onClick={() => openDirectWhatsapp('mobile_menu')}>
              Falar direto no WhatsApp
            </button>
            <button className="button button--primary button--full" onClick={() => openLola('mobile_menu')}>
              Conversar com a Lola
            </button>
          </nav>
        )}
      </header>

      <main id="conteudo">
        <section className="hero" id="topo">
          <div className="hero__texture" aria-hidden="true" />
          <div className="container hero__grid">
            <div className="hero__copy reveal">
              <span className="eyebrow"><Sparkles size={14} /> Consulta Integrada Chamon</span>
              <h1>Emagrecer não deveria custar a sua saúde.</h1>
              <p className="hero__lead">
                Cardiologia e nutrição conectadas para entender o que está por trás do peso
                e construir uma estratégia que faça sentido para o seu corpo, sua rotina e o seu futuro.
              </p>
              <div className="hero__actions">
                <button className="button button--whatsapp button--large" onClick={() => openDirectWhatsapp('hero_primary')}>
                  Falar direto no WhatsApp <MessageCircle size={19} />
                </button>
                <button className="button button--ghost button--large" onClick={() => openLola('hero_secondary')}>
                  Entender antes com a Lola <ArrowRight size={18} />
                </button>
              </div>
              <ul className="hero__trust" aria-label="Diferenciais da consulta">
                <li><Check size={15} /> Cerca de 2 horas</li>
                <li><Check size={15} /> Médico + nutricionista</li>
                <li><Check size={15} /> Plano construído no mesmo dia</li>
              </ul>
            </div>

            <div className="hero__portrait reveal reveal--delay">
              <div className="hero__image-wrap">
                <img src="/team/robson-chamon.jpg" alt="Dr. Robson Chamon no consultório" width="1404" height="1452" />
                <div className="hero__credential">
                  <span>Dr. Robson Chamon</span>
                  <strong>Cardiologista</strong>
                  <small>CRM-ES 11.252 · RQE 9.306</small>
                </div>
              </div>
              <div className="hero__accent-card">
                <HeartPulse size={23} />
                <div><strong>Saúde agora e no futuro.</strong><span>O peso é uma parte da história, não o diagnóstico inteiro.</span></div>
              </div>
            </div>
          </div>
          <div className="container hero__confidence">
            <span>Avaliação integrada</span><i />
            <span>Composição corporal</span><i />
            <span>Prescrição médica</span><i />
            <span>Plano alimentar</span>
          </div>
        </section>

        <section className="section section--warm problem-section">
          <div className="container">
            <div className="section-heading section-heading--split">
              <div>
                <span className="eyebrow">O ponto de virada</span>
                <h2>Talvez você não precise de mais uma dieta.<br />Precisa que alguém conecte os pontos.</h2>
              </div>
              <p>
                Peso, sono, pressão, exames, fome, massa muscular e rotina não acontecem em gavetas separadas.
                Um tratamento sério começa quando a equipe olha para tudo isso junto.
              </p>
            </div>

            <div className="editorial-grid">
              <article className="editorial-card">
                <span>01</span><Activity size={24} />
                <h3>Quando o corpo parece travado</h3>
                <p>A investigação vai além da força de vontade e procura fatores clínicos, metabólicos e comportamentais.</p>
              </article>
              <article className="editorial-card editorial-card--dark">
                <span>02</span><Dna size={24} />
                <h3>Quando uma solução isolada não basta</h3>
                <p>Medicamento, alimentação e treino precisam conversar entre si — e mudar conforme os seus dados mudam.</p>
              </article>
              <article className="editorial-card">
                <span>03</span><HeartPulse size={24} />
                <h3>Quando emagrecer também é prevenção</h3>
                <p>Risco cardiovascular, disposição e longevidade entram na estratégia desde o início, não como nota de rodapé.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="section consultation-section" id="consulta">
          <div className="container consultation-grid">
            <div className="consultation-copy">
              <span className="eyebrow">Consulta Integrada Chamon</span>
              <h2>Duas horas para ouvir, medir, conectar e decidir.</h2>
              <p>
                Você chega à consulta com a equipe já preparada. Dr. Robson e Clara analisam o mesmo caso,
                na mesma mesa, e constroem um plano inicial completo — sem empurrar decisões para uma sequência
                de consultas desconectadas.
              </p>
              <blockquote>
                <Quote size={22} />
                <p>“Não adianta entregar um tratamento que reduz a chance de morrer daqui a 30 anos se a pessoa se sente mal hoje.”</p>
                <cite>Dr. Robson Chamon</cite>
              </blockquote>
              <button className="button button--primary" onClick={() => openLola('consultation_section')}>
                Entender se faz sentido para mim <ArrowRight size={18} />
              </button>
            </div>

            <ol className="consultation-steps">
              <li>
                <span><ClipboardCheck size={21} /></span>
                <div><small>Antes da consulta</small><h3>Contexto antes de chegar</h3><p>Questionários e orientação sobre exames para aproveitar melhor o encontro.</p></div>
              </li>
              <li>
                <span><Stethoscope size={21} /></span>
                <div><small>No consultório</small><h3>História clínica conectada</h3><p>Sintomas, exames, pressão, alimentação, rotina, objetivos e risco cardiovascular.</p></div>
              </li>
              <li>
                <span><ScanLine size={21} /></span>
                <div><small>Medir para decidir</small><h3>Composição corporal</h3><p>Bioimpedância, medidas e ultrassom BodyMetryx quando indicado.</p></div>
              </li>
              <li>
                <span><CalendarCheck size={21} /></span>
                <div><small>Saída da consulta</small><h3>Plano inicial estruturado</h3><p>Prescrição médica individual e plano alimentar, com próximos passos claros.</p></div>
              </li>
            </ol>
          </div>
        </section>

        <section className="section section--navy measurement-section">
          <div className="container measurement-grid">
            <div className="measurement-visual" aria-hidden="true">
              <div className="measurement-orbit measurement-orbit--one" />
              <div className="measurement-orbit measurement-orbit--two" />
              <div className="measurement-core"><LineChart size={46} /><span>Dados que<br />orientam decisões</span></div>
              <div className="measurement-tag measurement-tag--a">Massa muscular</div>
              <div className="measurement-tag measurement-tag--b">Gordura corporal</div>
              <div className="measurement-tag measurement-tag--c">Risco cardiometabólico</div>
            </div>
            <div className="measurement-copy">
              <span className="eyebrow eyebrow--light">Tecnologia com propósito</span>
              <h2>Não é sobre colecionar dados.<br />É sobre tomar decisões melhores.</h2>
              <p>
                A balança sozinha não mostra o que foi perdido, preservado ou melhorado. Por isso, a avaliação
                conecta composição corporal, exames, sintomas e hábitos — sem prometer que um único número conte toda a história.
              </p>
              <div className="measurement-list">
                <div><ScanLine size={21} /><span><strong>Ultrassom BodyMetryx</strong>acompanha espessura de gordura e músculo.</span></div>
                <div><BarChart3 size={21} /><span><strong>Bioimpedância</strong>organiza massa muscular, gordura e água corporal.</span></div>
                <div><Microscope size={21} /><span><strong>Exames e sinais clínicos</strong>colocam a composição no contexto certo.</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="section team-section" id="equipe">
          <div className="container">
            <div className="section-heading section-heading--center">
              <span className="eyebrow">Uma equipe, uma estratégia</span>
              <h2>Medicina e nutrição trabalhando na mesma direção.</h2>
              <p>O cuidado é integrado desde a primeira conversa até o plano que você leva para casa.</p>
            </div>

            <div className="team-grid">
              <article className="team-card team-card--robson">
                <div className="team-card__image"><img src="/team/robson-chamon.jpg" alt="Dr. Robson Chamon" loading="lazy" /></div>
                <div className="team-card__content">
                  <span>Visão médica e cardiometabólica</span>
                  <h3>Dr. Robson Chamon</h3>
                  <p>Cardiologista. Médico com pós-graduação em Nutrologia.</p>
                  <small>CRM-ES 11.252 · RQE 9.306 (Cardiologia)</small>
                  <a href="https://www.instagram.com/dr.robsonchamon" target="_blank" rel="noreferrer" onClick={() => trackEvent('social_click', { profile: 'robson' })}>
                    <Instagram size={17} /> @dr.robsonchamon
                  </a>
                </div>
              </article>

              <article className="team-card team-card--clara">
                <div className="team-card__image"><img src="/team/clara-maria-nunes.jpg" alt="Nutricionista Clara Maria Nunes" loading="lazy" /></div>
                <div className="team-card__content">
                  <span>Nutrição que cabe na vida real</span>
                  <h3>Clara Maria Nunes</h3>
                  <p>Nutricionista com olhar funcional e estratégia alimentar construída para a sua rotina, preferências e contexto.</p>
                  <small>CRN 10100434</small>
                  <a href="https://www.instagram.com/nutriclaramn" target="_blank" rel="noreferrer" onClick={() => trackEvent('social_click', { profile: 'clara' })}>
                    <Instagram size={17} /> @nutriclaramn
                  </a>
                </div>
                <img className="team-card__signature" src="/brand/clara-logo.png" alt="" aria-hidden="true" />
              </article>
            </div>
          </div>
        </section>

        <section className="section outcomes-section">
          <div className="container outcomes-grid">
            <div>
              <span className="eyebrow">Resultados com contexto</span>
              <h2>Uma boa evolução é maior que uma foto de antes e depois.</h2>
              <p>
                Cada pessoa responde de forma diferente. Por isso, o acompanhamento observa mudanças que importam
                para a vida e para a saúde — sem transformar um caso individual em promessa para todos.
              </p>
            </div>
            <div className="outcome-lines">
              <div><HeartPulse size={21} /><span><strong>Saúde cardiometabólica</strong>Pressão, exames, sintomas e segurança clínica.</span></div>
              <div><Activity size={21} /><span><strong>Composição e força</strong>Perder gordura protegendo massa muscular e função.</span></div>
              <div><Utensils size={21} /><span><strong>Adesão na rotina</strong>Alimentação que funciona fora do papel.</span></div>
              <div><LineChart size={21} /><span><strong>Dados ao longo do tempo</strong>Decisões ajustadas com base na evolução real.</span></div>
            </div>
          </div>
        </section>

        <section className="section hawthorne-section" id="acompanhamento">
          <div className="container">
            <div className="hawthorne-section__intro">
              <div>
                <span className="eyebrow">Acompanhamento Hawthorne</span>
                <h2>Entre uma consulta e outra, os dados continuam contando a história.</h2>
              </div>
              <div>
                <p className="hawthorne-section__summary" id="hawthorne-motion-summary">
                  Quando houver indicação, o Hawthorne organiza registros de alimentação, rotina, evolução e monitoramento
                  para que paciente e equipe enxerguem o que mudou — e decidam o próximo passo com mais contexto.
                </p>
                <p className="hawthorne-section__qualifier">O formato do acompanhamento é definido individualmente após a Consulta Integrada.</p>
              </div>
            </div>

            <HawthorneMotionShowcase />

            <div className="hawthorne-benefits" role="list" aria-label="Recursos do acompanhamento Hawthorne">
              <article className="hawthorne-benefit" role="listitem"><Utensils size={22} /><strong>Registro</strong><span>Alimentação e rotina organizadas no mesmo contexto.</span></article>
              <article className="hawthorne-benefit" role="listitem"><BarChart3 size={22} /><strong>Evolução</strong><span>Tendências e mudanças visíveis ao longo do tempo.</span></article>
              <article className="hawthorne-benefit" role="listitem"><ClipboardCheck size={22} /><strong>Plano</strong><span>Orientações estruturadas para apoiar a continuidade.</span></article>
              <article className="hawthorne-benefit" role="listitem"><Activity size={22} /><strong>Linha Reta/CGM</strong><span>Monitoramento contínuo quando indicado.</span></article>
            </div>

            <div className="hawthorne-section__cta">
              <button className="button button--light" onClick={() => openLola('followup_section')}>
                Conversar sobre a jornada <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </section>

        <section className="section lola-section">
          <div className="container lola-grid">
            <div className="lola-demo" aria-hidden="true">
              <div className="lola-demo__header"><span>L</span><div><strong>Lola</strong><small>Concierge digital</small></div><i /></div>
              <div className="lola-demo__body">
                <p>Além do peso, o que mais fez você pensar que agora era a hora de cuidar disso?</p>
                <p className="is-user">Quero voltar a ter disposição e cuidar melhor da minha saúde.</p>
                <p>Entendi. Posso te explicar como a consulta conecta essas duas partes?</p>
              </div>
              <div className="lola-demo__footer">Responde no site · Handoff com contexto</div>
            </div>
            <div className="lola-copy">
              <span className="eyebrow eyebrow--light">Lola no site</span>
              <h2>Antes do WhatsApp, uma conversa que realmente prepara o atendimento.</h2>
              <p>
                A Lola entende o motivo real da busca, explica a consulta em micro-passos, apresenta o valor no momento certo
                e entrega o handoff para a equipe com um código de atendimento — sem colocar dados sensíveis no link.
              </p>
              <ul>
                <li><ShieldCheck size={18} /> Limites clínicos explícitos</li>
                <li><UserRoundCheck size={18} /> Humano disponível a qualquer momento</li>
                <li><ClipboardCheck size={18} /> Origem e conversa preparadas para o CRM</li>
              </ul>
              <button className="button button--coral" onClick={() => openLola('lola_section')}>
                Começar conversa <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </section>

        <section className="section faq-section" id="duvidas">
          <div className="container faq-grid">
            <div className="faq-intro">
              <span className="eyebrow">Dúvidas frequentes</span>
              <h2>Informação clara antes de qualquer decisão.</h2>
              <p>Se a sua dúvida não estiver aqui, a Lola explica o que é comercial e encaminha o que exige avaliação da equipe.</p>
              <button className="button button--text" onClick={() => openLola('faq_intro')}>
                Perguntar à Lola <ArrowRight size={17} />
              </button>
            </div>
            <div className="faq-list">
              {FAQS.map((faq, index) => (
                <details key={faq.question} onToggle={(event) => {
                  if (event.currentTarget.open) trackEvent('faq_open', { faq_index: index + 1 });
                }}>
                  <summary>{faq.question}<span aria-hidden="true">+</span></summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="section final-cta">
          <div className="container final-cta__card">
            <div>
              <span className="eyebrow eyebrow--light">Seu próximo passo</span>
              <h2>Escolha como prefere começar.</h2>
              <p>Fale agora com a equipe no WhatsApp ou entenda primeiro a consulta em uma conversa com a Lola.</p>
            </div>
            <div className="final-cta__actions">
              <button className="button button--whatsapp button--large" onClick={() => openDirectWhatsapp('final_cta_primary')}>
                Falar direto no WhatsApp <MessageCircle size={19} />
              </button>
              <button className="button button--light button--large" onClick={() => openLola('final_cta_secondary')}>
                Entender antes com a Lola <ArrowRight size={19} />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container site-footer__grid">
          <div className="site-footer__brand">
            <img src="/brand/chamon-logo.png" alt="Dr. Chamon Cardiologia Clínica" />
            <p>Emagrecimento como parte de um cuidado maior: saúde, autonomia e longevidade.</p>
          </div>
          <div>
            <strong>Atendimento</strong>
            <a href="https://maps.app.goo.gl/AsV8GsD31DwLdYk98" target="_blank" rel="noreferrer" onClick={() => trackEvent('location_click', { placement: 'footer' })}>
              <MapPin size={16} /> Rua José Alexandre Buaiz, 190, sala 912<br />Enseada do Suá · Vitória, ES
            </a>
          </div>
          <div>
            <strong>Responsabilidade médica</strong>
            <p>Dr. Robson Andrade Chamon do Carmo<br />CRM-ES 11.252 · RQE 9.306</p>
            <small>Cardiologia. Pós-graduação em Nutrologia — NÃO ESPECIALISTA.</small>
          </div>
        </div>
        <div className="container site-footer__bottom">
          <span>Chamon Soluções em Saúde LTDA · CNPJ 62.724.970/0001-97</span>
          <span>© {new Date().getFullYear()} · Resultados variam de pessoa para pessoa.</span>
        </div>
      </footer>

      <LolaChat isOpen={chatOpen} onOpenChange={changeLolaState} onDirectWhatsapp={openDirectWhatsapp} />
      <CookieConsent />
    </div>
  );
}

export default App;
