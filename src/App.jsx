import React, { useState, useEffect, useRef } from 'react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  Stethoscope,
  Apple,
  Clock,
  Activity,
  FileText,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Calendar,
  Microscope,
  ScanLine,
  UserCheck,
  Instagram,
  MapPin,
  Phone,
  ArrowRight,
  Sparkles,
  TrendingDown,
  HeartPulse,
  Award,
  Shield,
  Zap,
} from 'lucide-react';
import CardStackCarousel from './components/CardStackCarousel';

// 5 placeholder before/after pairs — replace with real patient photos later
// Portrait crop: w=400 h=560 (~5:7 ratio)
const TRANSFORMATION_CARDS = [
  {
    label: 'Ana S., 42 anos',
    result: '−14 kg em 4 meses',
    before: 'https://images.unsplash.com/photo-1587614382346-4ec70e388b28?auto=format&fit=crop&w=400&h=560&q=80',
    after:  'https://images.unsplash.com/photo-1571019613576-2b22c76fd955?auto=format&fit=crop&w=400&h=560&q=80',
  },
  {
    label: 'Carlos M., 48 anos',
    result: '−18 kg em 5 meses',
    before: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&h=560&q=80',
    after:  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=400&h=560&q=80',
  },
  {
    label: 'Fernanda L., 35 anos',
    result: '−10 kg em 3 meses',
    before: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&h=560&q=80',
    after:  'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=400&h=560&q=80',
  },
  {
    label: 'Roberto A., 52 anos',
    result: '−22 kg em 6 meses',
    before: 'https://images.unsplash.com/photo-1557053910-d9eadeed1c58?auto=format&fit=crop&w=400&h=560&q=80',
    after:  'https://images.unsplash.com/photo-1477332552946-cfb384aeaf1c?auto=format&fit=crop&w=400&h=560&q=80',
  },
  {
    label: 'Marcia K., 45 anos',
    result: '−16 kg em 5 meses',
    before: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&h=560&q=80',
    after:  'https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=400&h=560&q=80',
  },
];

/* =============================================================================
  ÁREA DE CONFIGURAÇÃO
  =============================================================================
*/
const CONFIG = {
  colors: {
    primary: "#131E35",
    secondary: "#F14875",
    accent: "#0074e4",
    background: "#F8FAFC"
  },
  images: {
    heroBg: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80",
    drRobson: "https://firebasestorage.googleapis.com/v0/b/smartloss.firebasestorage.app/o/landing%20page%20docs%2FAISelect_20251206_232356_Chrome.jpg?alt=media&token=a161b47a-b73f-42df-8ac1-bc085d0d471e",
    nutriClara: "https://firebasestorage.googleapis.com/v0/b/smartloss.firebasestorage.app/o/landing%20page%20docs%2Ffoto_Clara.jpg?alt=media&token=bab4bd32-429a-4d23-a5b4-62e4e638746c",
    logo: "https://firebasestorage.googleapis.com/v0/b/smartloss.firebasestorage.app/o/landing%20page%20docs%2FColor%20logo%20-%20no%20background.png?alt=media&token=5f662965-8a81-4d5f-acc7-2a2ea90da975",
    techImage: "https://images.unsplash.com/photo-1579684385136-36aa75bd934c?auto=format&fit=crop&q=80",
  },
  gtmId: "GTM-5MDWHJP6",
  whatsapp: {
    number: "5527997451426",
    message: "Olá! Gostaria de saber mais informações sobre o protocolo de emagrecimento."
  },
  links: {
    instagramRobson: "https://www.instagram.com/dr.robsonchamon",
    instagramClara: "https://www.instagram.com/nutriclaramn",
    maps: "https://maps.app.goo.gl/AsV8GsD31DwLdYk98"
  }
};
/* =============================================================================
  FIM DA ÁREA DE CONFIGURAÇÃO
  =============================================================================
*/

// ─── Animation Variants ─────────────────────────────────────────────────────

const easing = [0.22, 1, 0.36, 1];

const fadeInUp = {
  hidden: { opacity: 0, y: 60 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: easing } }
};

const fadeInLeft = {
  hidden: { opacity: 0, x: -60 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.65, ease: easing } }
};

const fadeInRight = {
  hidden: { opacity: 0, x: 60 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.65, ease: easing } }
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.82 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.55, ease: easing } }
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.13, delayChildren: 0.05 } }
};

const staggerFast = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } }
};

// ─── GTM ────────────────────────────────────────────────────────────────────

const GoogleTagManager = ({ gtmId }) => {
  useEffect(() => {
    if (!gtmId) return;
    const script = document.createElement('script');
    script.innerHTML = `
      (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
      new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
      j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
      'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
      })(window,document,'script','dataLayer','${gtmId}');
    `;
    document.head.appendChild(script);
    const noscript = document.createElement('noscript');
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.googletagmanager.com/ns.html?id=${gtmId}`;
    iframe.height = "0"; iframe.width = "0";
    iframe.style.display = "none"; iframe.style.visibility = "hidden";
    noscript.appendChild(iframe);
    document.body.appendChild(noscript);
  }, [gtmId]);
  return null;
};

// ─── CTA Button ─────────────────────────────────────────────────────────────

const CTAButton = ({ text, subtext, onClick, className = "", size = "default" }) => (
  <motion.button
    onClick={onClick}
    whileHover={{ scale: 1.05 }}
    whileTap={{ scale: 0.97 }}
    style={{
      background: `linear-gradient(135deg, ${CONFIG.colors.secondary}, #d63264, ${CONFIG.colors.secondary})`,
      backgroundSize: '200% auto',
    }}
    className={`group relative flex flex-col items-center justify-center text-white rounded-full shadow-lg overflow-hidden glow-pink transition-all duration-300
      ${size === 'large' ? 'px-10 py-5' : 'px-8 py-4'} ${className}`}
  >
    {/* Pulse rings */}
    <span className="absolute inset-0 rounded-full pulse-ring" style={{ color: CONFIG.colors.secondary }} />
    {/* Shimmer sweep */}
    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700 ease-in-out" />
    <span className={`font-bold tracking-wide flex items-center gap-2 z-10 ${size === 'large' ? 'text-xl' : 'text-lg'}`}>
      {text}
      <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-300" />
    </span>
    {subtext && (
      <span className="text-xs text-white/85 font-light z-10 mt-0.5">{subtext}</span>
    )}
  </motion.button>
);

// ─── Accordion ──────────────────────────────────────────────────────────────

const AccordionItem = ({ question, answer, isOpen, onClick }) => (
  <div className="border-b border-slate-200 last:border-0">
    <button
      className="w-full py-5 text-left flex justify-between items-center hover:text-slate-700 transition-colors focus:outline-none"
      onClick={onClick}
    >
      <span className="text-lg font-medium text-slate-800 pr-4">{question}</span>
      <motion.span
        animate={{ rotate: isOpen ? 180 : 0 }}
        transition={{ duration: 0.3 }}
        className="shrink-0"
      >
        <ChevronDown style={{ color: isOpen ? CONFIG.colors.secondary : '#94a3b8' }} />
      </motion.span>
    </button>
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          key="content"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.35, ease: easing }}
          className="overflow-hidden"
        >
          <p className="text-slate-600 leading-relaxed pb-5">{answer}</p>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

// ─── Section Wrapper ─────────────────────────────────────────────────────────

const Section = ({ children, className = "", id, style }) => (
  <section id={id} className={`relative overflow-hidden ${className}`} style={style}>
    {children}
  </section>
);

// ─── Main App ────────────────────────────────────────────────────────────────

export default function App() {
  const [openFaqIndex, setOpenFaqIndex] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleFaq = (i) => setOpenFaqIndex(openFaqIndex === i ? null : i);

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const openWhatsapp = () => {
    const msg = encodeURIComponent(CONFIG.whatsapp.message);
    window.open(`https://wa.me/${CONFIG.whatsapp.number}?text=${msg}`, '_blank');
  };

  const openLink = (url) => window.open(url, '_blank');

  return (
    <div className="font-sans text-slate-800 bg-slate-50 antialiased">
      <GoogleTagManager gtmId={CONFIG.gtmId} />

      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <motion.header
        className={`fixed w-full z-50 transition-all duration-400 ${
          isScrolled ? 'bg-white/95 backdrop-blur-md shadow-sm py-2' : 'bg-transparent py-4'
        }`}
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: easing }}
      >
        <div className="container mx-auto px-4 md:px-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img
              src={CONFIG.images.logo}
              alt="Logo"
              className={`w-auto object-contain transition-all duration-300 ${isScrolled ? 'h-10' : 'h-12 md:h-14'}`}
            />
            <div>
              <h1 className={`font-bold text-lg leading-tight transition-colors ${isScrolled ? 'text-slate-900' : 'text-slate-900 md:text-white'}`}>
                Dr. Robson Chamon
              </h1>
              <p className={`text-xs tracking-wider uppercase transition-colors ${isScrolled ? 'text-slate-500' : 'text-slate-600 md:text-slate-200'}`}>
                & Nutri Clara Maria
              </p>
            </div>
          </div>

          <nav className="hidden md:flex gap-8">
            {['O Método', 'Diferenciais', 'Especialistas', 'FAQ'].map((item) => (
              <button
                key={item}
                onClick={() => scrollToSection(item.toLowerCase().replace(' ', '-'))}
                className={`text-sm font-medium hover:opacity-80 transition-colors relative group ${isScrolled ? 'text-slate-600' : 'text-white/90'}`}
              >
                {item}
                <span
                  className="absolute -bottom-0.5 left-0 h-0.5 w-0 group-hover:w-full transition-all duration-300 rounded-full"
                  style={{ backgroundColor: CONFIG.colors.secondary }}
                />
              </button>
            ))}
          </nav>

          <motion.button
            onClick={openWhatsapp}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            className={`hidden md:block px-6 py-2.5 rounded-full text-sm font-bold transition-all shadow-md hover:shadow-lg ${
              isScrolled ? 'text-white hover:opacity-90' : 'bg-white text-slate-900 hover:bg-slate-50'
            }`}
            style={isScrolled ? { backgroundColor: CONFIG.colors.secondary } : {}}
          >
            Agendar Consulta
          </motion.button>
        </div>
      </motion.header>

      {/* ── HERO ────────────────────────────────────────────────────────── */}
      <Section className="min-h-screen flex items-center pt-20 pb-10">
        {/* Background */}
        <div className="absolute inset-0 z-0">
          <img
            src={CONFIG.images.heroBg}
            alt="Consultório médico moderno"
            className="w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(105deg, ${CONFIG.colors.primary}F5 0%, ${CONFIG.colors.primary}CC 45%, ${CONFIG.colors.primary}66 75%, transparent 100%)`
            }}
          />
        </div>

        {/* Floating orbs */}
        <div className="absolute top-1/4 right-1/4 w-72 h-72 rounded-full blur-3xl opacity-20 float-slow pointer-events-none"
          style={{ backgroundColor: CONFIG.colors.secondary }} />
        <div className="absolute bottom-1/3 right-1/3 w-48 h-48 rounded-full blur-2xl opacity-15 float-medium pointer-events-none"
          style={{ backgroundColor: CONFIG.colors.accent }} />

        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="visible"
            className="max-w-3xl text-white space-y-7"
          >
            {/* Badge */}
            <motion.div variants={fadeInUp}>
              <div
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-semibold tracking-widest uppercase"
                style={{
                  color: CONFIG.colors.secondary,
                  borderColor: `${CONFIG.colors.secondary}50`,
                  backgroundColor: `${CONFIG.colors.secondary}20`
                }}
              >
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: CONFIG.colors.secondary }}
                />
                Protocolo Exclusivo de Emagrecimento
              </div>
            </motion.div>

            {/* Headline */}
            <motion.h1
              variants={fadeInUp}
              className="text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.08] tracking-tight"
            >
              Não é apenas{' '}
              <span className="block">perder peso.</span>
              <span
                className="block shimmer-text"
                style={{
                  backgroundImage: `linear-gradient(90deg, ${CONFIG.colors.secondary}, #ffffff, ${CONFIG.colors.secondary})`,
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                  backgroundSize: '200% auto',
                  animation: 'shimmer 4s linear infinite',
                }}
              >
                É projetar sua longevidade.
              </span>
            </motion.h1>

            {/* Sub */}
            <motion.p variants={fadeInUp} className="text-xl text-slate-200 leading-relaxed font-light max-w-xl">
              Cardiologia, Nutrologia e Nutrição unidas em uma avaliação de 90 minutos.
              Um olhar clínico, metabólico e comportamental para transformar sua saúde de forma definitiva.
            </motion.p>

            {/* CTA */}
            <motion.div variants={fadeInUp} className="pt-2">
              <CTAButton
                text="Quero agendar minha avaliação"
                subtext="Vagas limitadas para este mês"
                onClick={openWhatsapp}
                size="large"
              />
            </motion.div>

            {/* Trust badges */}
            <motion.div
              variants={staggerFast}
              className="pt-6 flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-slate-300"
            >
              {['Análise 360º', 'Ultrassom BodyMetryx', 'Exames Laboratoriais'].map((item, idx) => (
                <motion.div key={idx} variants={fadeInUp} className="flex items-center gap-2">
                  <CheckCircle2 style={{ color: CONFIG.colors.secondary }} size={18} />
                  <span>{item}</span>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>

        {/* Bottom wave */}
        <div className="absolute bottom-0 left-0 right-0 h-16 z-10 pointer-events-none"
          style={{
            background: `linear-gradient(to bottom, transparent, ${CONFIG.colors.background})`,
          }} />
      </Section>

      {/* ── STATS BAR ────────────────────────────────────────────────────── */}
      <Section className="bg-white py-8 border-b border-slate-100">
        <div className="container mx-auto px-4 md:px-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center"
          >
            {[
              { icon: HeartPulse, num: "90min", label: "Consulta Dedicada" },
              { icon: Award, num: "2 Especialistas", label: "Simultâneos" },
              { icon: Shield, num: "100%", label: "Avaliação Personalizada" },
              { icon: TrendingDown, num: "Definitivo", label: "Protocolo Integrado" },
            ].map((s, i) => (
              <motion.div key={i} variants={scaleIn} className="flex flex-col items-center gap-2">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center mb-1"
                  style={{ backgroundColor: `${CONFIG.colors.secondary}18`, color: CONFIG.colors.secondary }}
                >
                  <s.icon size={22} />
                </div>
                <span className="text-2xl font-extrabold text-slate-900" style={{ color: CONFIG.colors.primary }}>{s.num}</span>
                <span className="text-sm text-slate-500 font-medium">{s.label}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </Section>

      {/* ── PROBLEMA vs SOLUÇÃO ─────────────────────────────────────────── */}
      <Section className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <motion.div
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="max-w-3xl mx-auto text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Por que dietas genéricas falham?</h2>
            <p className="text-slate-500 text-lg leading-relaxed">
              O tratamento da obesidade exige mais do que força de vontade. Exige o entendimento da sua biologia,
              do seu metabolismo e do seu comportamento. Sem investigar a raiz, o efeito sanfona é inevitável.
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="grid md:grid-cols-3 gap-8"
          >
            {/* Card 1 */}
            <motion.div
              variants={fadeInUp}
              whileHover={{ y: -8, transition: { duration: 0.3 } }}
              className="bg-slate-50 p-8 rounded-2xl border border-slate-100 hover:shadow-xl hover:border-slate-200 transition-shadow"
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6"
                style={{ backgroundColor: `${CONFIG.colors.primary}15`, color: CONFIG.colors.primary }}
              >
                <Activity size={26} />
              </div>
              <h3 className="text-xl font-bold mb-3">Visão Médica</h3>
              <p className="text-slate-600 leading-relaxed">
                Dr. Robson investiga questões hormonais, metabólicas e cardiovasculares que podem estar "travando" seu emagrecimento.
              </p>
            </motion.div>

            {/* Card 2 */}
            <motion.div
              variants={fadeInUp}
              whileHover={{ y: -8, transition: { duration: 0.3 } }}
              className="bg-slate-50 p-8 rounded-2xl border border-slate-100 hover:shadow-xl hover:border-slate-200 transition-shadow"
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6"
                style={{ backgroundColor: `${CONFIG.colors.secondary}15`, color: CONFIG.colors.secondary }}
              >
                <Apple size={26} />
              </div>
              <h3 className="text-xl font-bold mb-3">Estratégia Nutricional</h3>
              <p className="text-slate-600 leading-relaxed">
                Nutri Clara Maria traduz a ciência em pratos reais, adaptando a dieta à sua rotina, preferências e perfil comportamental.
              </p>
            </motion.div>

            {/* Card 3 — featured */}
            <motion.div
              variants={scaleIn}
              whileHover={{ y: -8, transition: { duration: 0.3 } }}
              className="text-white p-8 rounded-2xl shadow-2xl md:-translate-y-4 relative overflow-hidden"
              style={{ backgroundColor: CONFIG.colors.primary }}
            >
              <div
                className="absolute top-0 right-0 w-48 h-48 rounded-full blur-3xl -mr-24 -mt-24 opacity-40"
                style={{ backgroundColor: CONFIG.colors.secondary }}
              />
              <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full blur-2xl -ml-16 -mb-16 opacity-20"
                style={{ backgroundColor: CONFIG.colors.accent }} />
              <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mb-6 relative z-10">
                <UserCheck size={26} style={{ color: CONFIG.colors.secondary }} />
              </div>
              <h3 className="text-xl font-bold mb-3 relative z-10">A Integração</h3>
              <p className="text-slate-300 leading-relaxed relative z-10">
                Você não é fatiado em pedaços. Nossa consulta é conjunta. Analisamos, discutimos e planejamos{' '}
                <strong style={{ color: CONFIG.colors.secondary }}>juntos</strong> com você.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </Section>

      {/* ── JORNADA / TIMELINE ──────────────────────────────────────────── */}
      <Section id="o-metodo" className="py-24 bg-slate-50">
        {/* Top diagonal */}
        <div className="absolute top-0 left-0 right-0 h-16 bg-white"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 0)' }} />

        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <motion.div
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="text-center mb-16"
          >
            <div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-4"
              style={{ backgroundColor: `${CONFIG.colors.secondary}18`, color: CONFIG.colors.secondary }}
            >
              <Sparkles size={14} /> Passo a Passo
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900">Como funciona nossa Jornada</h2>
            <p className="text-slate-500 mt-4 text-lg">Um processo desenhado para não deixar pontas soltas.</p>
          </motion.div>

          <div className="relative">
            {/* Animated connector line (desktop) */}
            <div className="hidden md:block absolute top-8 left-[12.5%] right-[12.5%] h-0.5 z-0 overflow-hidden rounded-full"
              style={{ backgroundColor: `${CONFIG.colors.primary}15` }}>
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ backgroundColor: CONFIG.colors.secondary }}
                initial={{ width: '0%' }}
                whileInView={{ width: '100%' }}
                viewport={{ once: true }}
                transition={{ duration: 1.4, ease: easing, delay: 0.3 }}
              />
            </div>

            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className="grid md:grid-cols-4 gap-6 relative z-10"
            >
              {[
                { icon: FileText, title: "Pré-Consulta", desc: "Dr. Robson solicita exames laboratoriais. Você recebe questionários sobre comportamento e saúde.", color: CONFIG.colors.primary },
                { icon: ScanLine, title: "Tecnologia", desc: "No consultório, realizamos Bioimpedância e Ultrassom Biometryx para mapear sua composição.", color: CONFIG.colors.primary },
                { icon: Clock, title: "A Consulta (90min)", desc: "Análise de exames, exame clínico e discussão conjunta. Tempo de qualidade para ouvir você.", color: CONFIG.colors.secondary },
                { icon: Activity, title: "O Plano", desc: "Protocolo personalizado, medicamentoso (se necessário) e nutricional, focado em adesão.", color: CONFIG.colors.primary },
              ].map((step, idx) => (
                <motion.div
                  key={idx}
                  variants={fadeInUp}
                  whileHover={{ y: -10, transition: { duration: 0.3 } }}
                  className="bg-white rounded-2xl shadow-sm border border-slate-100 hover:shadow-lg transition-shadow relative pt-10 pb-6 px-6 text-center"
                >
                  {/* Number badge */}
                  <div
                    className="absolute -top-5 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-white text-sm shadow-lg border-4 border-slate-50"
                    style={{ backgroundColor: step.color }}
                  >
                    {idx + 1}
                  </div>

                  {/* Icon */}
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                    style={{ backgroundColor: `${step.color}15`, color: step.color }}
                  >
                    <step.icon size={26} />
                  </div>
                  <h3 className="font-bold text-lg mb-2 text-slate-900">{step.title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* CTA below journey */}
          <motion.div
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-14 text-center"
          >
            <CTAButton text="Quero começar minha jornada" onClick={openWhatsapp} />
          </motion.div>
        </div>
      </Section>

      {/* ── TECHNOLOGY ──────────────────────────────────────────────────── */}
      <Section id="diferenciais" className="py-24 text-white" style={{ backgroundColor: CONFIG.colors.primary }}>
        {/* Top diagonal */}
        <div className="absolute top-0 left-0 right-0 h-16 bg-slate-50"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 0, 0 100%)' }} />

        {/* Ambient glows */}
        <div
          className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full blur-[120px] opacity-20 pointer-events-none"
          style={{ backgroundColor: CONFIG.colors.secondary }}
        />
        <div
          className="absolute bottom-0 left-0 w-[300px] h-[300px] rounded-full blur-[80px] opacity-15 pointer-events-none"
          style={{ backgroundColor: CONFIG.colors.accent }}
        />

        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <motion.div
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="max-w-4xl mx-auto text-center mb-14"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-4"
              style={{ backgroundColor: `${CONFIG.colors.secondary}25`, color: CONFIG.colors.secondary }}>
              <Zap size={14} /> Tecnologia Avançada
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Não adivinhamos.<br />
              <span style={{ color: CONFIG.colors.secondary }}>Nós medimos.</span>
            </h2>
            <p className="text-slate-300 text-lg leading-relaxed max-w-2xl mx-auto">
              O peso na balança é apenas um número. Para tratar obesidade com seriedade, precisamos ver o que acontece por dentro. Utilizamos tecnologia de ponta na própria consulta.
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto"
          >
            {[
              {
                icon: ScanLine,
                title: "Ultrassom BodyMetryx",
                desc: "Tecnologia de ultrassom que \"escaneia\" sua composição corporal, permitindo visualizar a espessura da gordura e do músculo. Capaz de identificar e acompanhar evolução do Lipedema, bem como qualidade do músculo."
              },
              {
                icon: Activity,
                title: "Bioimpedância",
                desc: "Análise rápida que quantifica percentual de gordura, massa muscular, água corporal, massa óssea e taxa metabólica basal."
              }
            ].map((tech, idx) => (
              <motion.div
                key={idx}
                variants={fadeInUp}
                whileHover={{ y: -6, transition: { duration: 0.3 } }}
                className="bg-white/5 p-8 rounded-2xl border border-white/10 hover:border-white/25 hover:bg-white/8 transition-all"
              >
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:text-left text-center">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 bg-white/10"
                    style={{ boxShadow: `0 0 20px ${CONFIG.colors.secondary}30` }}
                  >
                    <tech.icon size={32} style={{ color: CONFIG.colors.secondary }} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">{tech.title}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">{tech.desc}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </Section>

      {/* ── BEFORE / AFTER CARD STACK ───────────────────────────────────── */}
      <Section className="py-24 bg-white" style={{ overflow: 'visible' }}>
        {/* Top wave */}
        <div className="absolute top-0 left-0 right-0 h-16"
          style={{ backgroundColor: CONFIG.colors.primary, clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 0)' }} />

        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">

            {/* Left — text */}
            <motion.div
              variants={fadeInLeft}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              className="lg:w-1/2 text-center lg:text-left"
            >
              <div
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-5"
                style={{ backgroundColor: `${CONFIG.colors.secondary}18`, color: CONFIG.colors.secondary }}
              >
                <TrendingDown size={14} /> Resultados Reais
              </div>
              <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-5 leading-tight">
                A transformação é{' '}
                <span style={{ color: CONFIG.colors.secondary }}>visível e mensurável</span>
              </h2>
              <p className="text-slate-500 text-lg leading-relaxed mb-8">
                Cada paciente tem uma história única. Nosso protocolo mede, acompanha e documenta cada etapa da sua evolução com tecnologia de ponta.
              </p>

              <motion.div
                variants={stagger}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="space-y-3 mb-10"
              >
                {[
                  { label: "Composição corporal monitorada", sub: "Ultrassom + Bioimpedância" },
                  { label: "Evolução documentada em cada consulta", sub: "Relatórios detalhados" },
                  { label: "Resultados sustentáveis e sem efeito sanfona", sub: "Protocolo integrado" },
                ].map((item, i) => (
                  <motion.div key={i} variants={fadeInUp} className="flex items-start gap-3">
                    <CheckCircle2 size={20} className="mt-0.5 shrink-0" style={{ color: CONFIG.colors.secondary }} />
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{item.label}</p>
                      <p className="text-xs text-slate-500">{item.sub}</p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>

              <CTAButton onClick={openWhatsapp} text="Quero minha transformação" />
            </motion.div>

            {/* Right — card stack */}
            <motion.div
              variants={fadeInRight}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className="lg:w-1/2 flex justify-center"
            >
              <CardStackCarousel cards={TRANSFORMATION_CARDS} />
            </motion.div>

          </div>
        </div>
      </Section>

      {/* ── SPECIALISTS ─────────────────────────────────────────────────── */}
      <Section id="especialistas" className="py-24 bg-slate-50">
        {/* Top diagonal */}
        <div className="absolute top-0 left-0 right-0 h-16 bg-white"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }} />

        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <motion.div
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900">Quem cuidará de você</h2>
            <p className="text-slate-500 mt-3 text-lg">Uma dupla que une rigor científico e cuidado humano.</p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-12 max-w-5xl mx-auto">
            {/* Dr Robson */}
            <motion.div
              variants={fadeInLeft}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              className="flex flex-col items-center text-center md:items-start md:text-left bg-white rounded-3xl p-8 shadow-sm border border-slate-100 hover:shadow-xl transition-shadow"
            >
              <div
                onClick={() => openLink(CONFIG.links.instagramRobson)}
                className="w-48 h-48 rounded-full overflow-hidden mb-6 shadow-xl relative group cursor-pointer"
                style={{ border: `4px solid ${CONFIG.colors.primary}` }}
              >
                <img src={CONFIG.images.drRobson} alt="Dr. Robson Chamon" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Instagram className="text-white" size={32} />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Dr. Robson Chamon</h3>
              <span className="font-semibold mb-4 text-sm" style={{ color: CONFIG.colors.secondary }}>
                Cardiologista &amp; Pós-graduado em Nutrologia
              </span>
              <p className="text-slate-600 leading-relaxed">
                Com um olhar clínico apurado para a saúde cardiovascular e metabólica, o Dr. Robson garante a segurança do seu processo de emagrecimento.
              </p>
            </motion.div>

            {/* Nutri Clara */}
            <motion.div
              variants={fadeInRight}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              className="flex flex-col items-center text-center md:items-start md:text-left bg-white rounded-3xl p-8 shadow-sm border border-slate-100 hover:shadow-xl transition-shadow"
            >
              <div
                onClick={() => openLink(CONFIG.links.instagramClara)}
                className="w-48 h-48 rounded-full overflow-hidden mb-6 shadow-xl relative group cursor-pointer"
                style={{ border: `4px solid ${CONFIG.colors.secondary}` }}
              >
                <img src={CONFIG.images.nutriClara} alt="Dra. Clara Maria" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Instagram className="text-white" size={32} />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Clara Maria</h3>
              <span className="font-semibold mb-4 text-sm" style={{ color: CONFIG.colors.secondary }}>
                Nutricionista Especialista em Emagrecimento
              </span>
              <p className="text-slate-600 leading-relaxed">
                Especialista em traduzir necessidades metabólicas em comida de verdade. Clara foca em emagrecimento saudável e sustentável.
              </p>
            </motion.div>
          </div>
        </div>
      </Section>

      {/* ── IDENTIFICAÇÃO ───────────────────────────────────────────────── */}
      <Section className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid md:grid-cols-2 gap-12 items-start">
            <motion.div
              variants={fadeInLeft}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
            >
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-8 leading-tight">
                Este protocolo é para você que…
              </h2>
              <motion.ul variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="space-y-4">
                {[
                  "Já tentou diversas dietas e volta a ganhar peso (efeito sanfona).",
                  "Sente cansaço excessivo, indisposição ou alterações de humor.",
                  "Busca um emagrecimento seguro, acompanhado por médicos.",
                  "Precisa controlar colesterol, glicose ou pressão alta.",
                  "Quer envelhecer com autonomia e vitalidade."
                ].map((item, i) => (
                  <motion.li key={i} variants={fadeInUp} className="flex items-start gap-3 group">
                    <div
                      className="shrink-0 mt-0.5 w-6 h-6 rounded-full flex items-center justify-center transition-transform group-hover:scale-110"
                      style={{ backgroundColor: `${CONFIG.colors.secondary}20` }}
                    >
                      <CheckCircle2 style={{ color: CONFIG.colors.secondary }} size={16} />
                    </div>
                    <span className="text-slate-700 text-lg leading-snug">{item}</span>
                  </motion.li>
                ))}
              </motion.ul>
              <motion.div variants={fadeInUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="mt-10">
                <CTAButton onClick={openWhatsapp} text="Sim, eu me identifico" />
              </motion.div>
            </motion.div>

            <motion.div
              variants={fadeInRight}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              className="bg-slate-50 rounded-3xl p-8 border-t-4 shadow-sm"
              style={{ borderColor: CONFIG.colors.secondary }}
            >
              <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `${CONFIG.colors.secondary}20`, color: CONFIG.colors.secondary }}
                >
                  <FileText size={16} />
                </span>
                O que inclui o Tratamento:
              </h3>
              <div className="space-y-5 divide-y divide-slate-200">
                {[
                  { title: "Análise Prévia", desc: "Solicitação e leitura de exames laboratoriais + Questionários de personalidade." },
                  { title: "Consulta Presencial (90min)", desc: "Com Dr. Robson e Clara Maria simultaneamente." },
                  { title: "Tecnologia Incluída", desc: "Bioimpedância e Ultrassom Biometryx inclusos na consulta." },
                  { title: "Plano de Ação Completo", desc: "Planejamento alimentar, prescrições e metas definidas." },
                ].map((item, i) => (
                  <div key={i} className="pt-5 first:pt-0">
                    <div className="flex items-start gap-3">
                      <span
                        className="w-2 h-2 rounded-full mt-2 shrink-0"
                        style={{ backgroundColor: CONFIG.colors.secondary }}
                      />
                      <div>
                        <span className="font-bold block text-slate-800">{item.title}</span>
                        <span className="text-sm text-slate-500 leading-relaxed">{item.desc}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </Section>

      {/* ── FAQ ─────────────────────────────────────────────────────────── */}
      <Section id="faq" className="py-24 bg-slate-50">
        <div className="container mx-auto px-4 md:px-6 max-w-3xl">
          <motion.h2
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="text-4xl font-bold text-center text-slate-900 mb-12"
          >
            Perguntas Frequentes
          </motion.h2>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 space-y-2"
          >
            {[
              { q: "Aceitam convênio médico?", a: "O atendimento é particular para garantir a duração de 90 minutos. Emitimos nota fiscal para reembolso." },
              { q: "Preciso levar exames?", a: "Sim. O Dr. Robson solicitará exames iniciais antes da consulta." },
              { q: "Onde é o consultório?", a: "Entre em contato pelo WhatsApp para receber a localização exata." }
            ].map((faq, i) => (
              <motion.div key={i} variants={fadeInUp}>
                <AccordionItem
                  question={faq.q}
                  answer={faq.a}
                  isOpen={openFaqIndex === i}
                  onClick={() => toggleFaq(i)}
                />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </Section>

      {/* ── CTA / CONTATO ───────────────────────────────────────────────── */}
      <Section id="contato" className="py-28 text-white" style={{ backgroundColor: CONFIG.colors.primary }}>
        {/* Top wave */}
        <div className="absolute top-0 left-0 right-0 h-16 bg-slate-50"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 0)' }} />

        {/* Ambient glows */}
        <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full blur-[120px] opacity-20 pointer-events-none"
          style={{ backgroundColor: CONFIG.colors.secondary, transform: 'translate(-40%, 40%)' }} />
        <div className="absolute top-0 right-0 w-80 h-80 rounded-full blur-[100px] opacity-15 pointer-events-none"
          style={{ backgroundColor: CONFIG.colors.accent, transform: 'translate(30%, -30%)' }} />

        <div className="container mx-auto px-4 md:px-6 text-center relative z-10">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
          >
            <motion.div variants={fadeInUp}>
              <div
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-6"
                style={{ backgroundColor: `${CONFIG.colors.secondary}25`, color: CONFIG.colors.secondary }}
              >
                <HeartPulse size={14} /> Comece Hoje
              </div>
            </motion.div>

            <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
              Pronto para iniciar<br />sua transformação?
            </motion.h2>

            <motion.p variants={fadeInUp} className="text-slate-300 text-xl mb-12 max-w-xl mx-auto leading-relaxed">
              Dê o primeiro passo para uma vida mais leve e longa.
            </motion.p>

            <motion.div variants={scaleIn} className="flex flex-col md:flex-row justify-center items-center gap-6 mb-14">
              <motion.button
                onClick={openWhatsapp}
                whileHover={{ scale: 1.06, boxShadow: '0 20px 40px rgba(37, 211, 102, 0.4)' }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-3 text-white px-10 py-5 rounded-full text-xl font-bold shadow-xl transition-colors hover:bg-green-500"
                style={{ backgroundColor: "#25D366" }}
              >
                <Phone size={24} />
                Agendar via WhatsApp
              </motion.button>
            </motion.div>

            <motion.div variants={staggerFast} className="flex flex-col md:flex-row justify-center gap-8 text-slate-400 text-sm">
              {[
                { icon: MapPin, label: "Localização Premium", action: () => openLink(CONFIG.links.maps) },
                { icon: Instagram, label: "@dr.robsonchamon", action: () => openLink(CONFIG.links.instagramRobson) },
                { icon: Instagram, label: "@nutriclaramn", action: () => openLink(CONFIG.links.instagramClara) },
              ].map((link, i) => (
                <motion.button
                  key={i}
                  variants={fadeInUp}
                  onClick={link.action}
                  whileHover={{ y: -2 }}
                  className="flex items-center justify-center gap-2 hover:text-white transition-colors"
                >
                  <link.icon size={18} style={{ color: CONFIG.colors.secondary }} />
                  <span>{link.label}</span>
                </motion.button>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </Section>

      {/* ── FOOTER ──────────────────────────────────────────────────────── */}
      <footer className="bg-slate-950 py-12 border-t border-slate-900">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <img src={CONFIG.images.logo} alt="Logo Rodapé" className="h-14 w-auto mx-auto mb-5 object-contain opacity-80" />
          <p className="text-slate-500 text-sm">
            &copy; {new Date().getFullYear()} Dr. Robson Chamon &amp; Nutri Clara Maria. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
