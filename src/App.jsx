import React, { useState, useEffect } from 'react';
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
  ArrowRight
} from 'lucide-react';

/* =============================================================================
  ÁREA DE CONFIGURAÇÃO (Atualizada com Links e Mensagens)
  =============================================================================
*/

const CONFIG = {
  // CORES DA SUA MARCA
  colors: {
    primary: "#131E35",    
    secondary: "#F14875",  
    accent: "#0074e4",     
    background: "#F8FAFC"  
  },

  // LINKS DAS IMAGENS
  images: {
    heroBg: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80", 
    drRobson: "https://firebasestorage.googleapis.com/v0/b/smartloss.firebasestorage.app/o/landing%20page%20docs%2FAISelect_20251206_232356_Chrome.jpg?alt=media&token=a161b47a-b73f-42df-8ac1-bc085d0d471e",
    nutriClara: "https://firebasestorage.googleapis.com/v0/b/smartloss.firebasestorage.app/o/landing%20page%20docs%2Ffoto_Clara.jpg?alt=media&token=bab4bd32-429a-4d23-a5b4-62e4e638746c",
    logo: "https://firebasestorage.googleapis.com/v0/b/smartloss.firebasestorage.app/o/landing%20page%20docs%2FColor%20logo%20-%20no%20background.png?alt=media&token=5f662965-8a81-4d5f-acc7-2a2ea90da975",
    techImage: "https://images.unsplash.com/photo-1579684385136-36aa75bd934c?auto=format&fit=crop&q=80" 
  },

  // TRACKING
  gtmId: "GTM-5MDWHJP6",
  
  // CONTATO E REDES SOCIAIS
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

// Componente para Injetar o GTM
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
    iframe.height = "0";
    iframe.width = "0";
    iframe.style.display = "none";
    iframe.style.visibility = "hidden";
    noscript.appendChild(iframe);
    document.body.appendChild(noscript);
    return () => {};
  }, [gtmId]);
  return null;
};

const CTAButton = ({ text, subtext, onClick, className = "" }) => (
  <button 
    onClick={onClick}
    style={{ 
      background: `linear-gradient(to right, ${CONFIG.colors.secondary}, ${CONFIG.colors.secondary}CC)` 
    }}
    className={`group relative flex flex-col items-center justify-center px-8 py-4 text-white rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 overflow-hidden ${className}`}
  >
    <div className="absolute inset-0 bg-white/10 group-hover:translate-x-full transition-transform duration-500 ease-out skew-x-12"></div>
    <span className="text-lg font-bold tracking-wide flex items-center gap-2 z-10">
      {text} <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
    </span>
    {subtext && <span className="text-xs text-white/90 font-light z-10 mt-1">{subtext}</span>}
  </button>
);

const AccordionItem = ({ question, answer, isOpen, onClick }) => {
  return (
    <div className="border-b border-slate-200 last:border-0">
      <button
        className="w-full py-5 text-left flex justify-between items-center hover:text-slate-700 transition-colors focus:outline-none"
        onClick={onClick}
      >
        <span className="text-lg font-medium text-slate-800">{question}</span>
        {isOpen ? <ChevronUp style={{ color: CONFIG.colors.secondary }} /> : <ChevronDown className="text-slate-400" />}
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? "max-h-96 opacity-100 pb-5" : "max-h-0 opacity-0"
        }`}
      >
        <p className="text-slate-600 leading-relaxed">{answer}</p>
      </div>
    </div>
  );
};

export default function App() {
  const [openFaqIndex, setOpenFaqIndex] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleFaq = (index) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Função centralizada para abrir WhatsApp com mensagem
  const openWhatsapp = () => {
    const messageEncoded = encodeURIComponent(CONFIG.whatsapp.message);
    window.open(`https://wa.me/${CONFIG.whatsapp.number}?text=${messageEncoded}`, '_blank');
  };

  // Função auxiliar para abrir links externos
  const openLink = (url) => {
    window.open(url, '_blank');
  };

  return (
    <div className="font-sans text-slate-800 bg-slate-50 antialiased">
      <GoogleTagManager gtmId={CONFIG.gtmId} />

      {/* --- Header / Navbar --- */}
      <header className={`fixed w-full z-50 transition-all duration-300 ${isScrolled ? 'bg-white/95 backdrop-blur-md shadow-sm py-2' : 'bg-transparent py-4'}`}>
        <div className="container mx-auto px-4 md:px-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <img 
               src={CONFIG.images.logo} 
               alt="Logo" 
               className={`h-12 w-auto object-contain transition-all ${isScrolled ? 'h-12' : 'h-14 md:h-16'}`} 
             />
             <div>
               <h1 className={`font-bold text-lg leading-tight ${isScrolled ? 'text-slate-900' : 'text-slate-900 md:text-white'}`}>Dr. Robson Chamon</h1>
               <p className={`text-xs tracking-wider uppercase ${isScrolled ? 'text-slate-500' : 'text-slate-600 md:text-slate-200'}`}>& Nutri Clara Maria</p>
             </div>
          </div>

          <nav className="hidden md:flex gap-8">
            {['O Método', 'Diferenciais', 'Especialistas', 'FAQ'].map((item) => (
              <button 
                key={item} 
                onClick={() => scrollToSection(item.toLowerCase().replace(' ', '-'))}
                className={`text-sm font-medium hover:opacity-80 transition-colors ${isScrolled ? 'text-slate-600' : 'text-white/90'}`}
              >
                {item}
              </button>
            ))}
          </nav>

          <button 
            onClick={openWhatsapp} // Alterado para abrir WhatsApp
            className={`hidden md:block px-6 py-2.5 rounded-full text-sm font-bold transition-all shadow-md hover:shadow-lg ${isScrolled ? 'text-white hover:opacity-90' : 'bg-white text-slate-900 hover:bg-slate-50'}`}
            style={isScrolled ? { backgroundColor: CONFIG.colors.secondary } : {}}
          >
            Agendar Consulta
          </button>
        </div>
      </header>

      {/* --- Hero Section --- */}
      <section className="relative min-h-screen flex items-center pt-20 pb-10 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src={CONFIG.images.heroBg} 
            alt="Consultório médico moderno" 
            className="w-full h-full object-cover object-center"
          />
          <div style={{ background: `linear-gradient(to right, ${CONFIG.colors.primary}, ${CONFIG.colors.primary}CC, transparent)` }} className="absolute inset-0"></div>
        </div>

        <div className="container mx-auto px-4 md:px-6 relative z-10 grid md:grid-cols-2 gap-12 items-center">
          <div className="max-w-2xl text-white space-y-6 animate-fade-in-up">
            <div 
              style={{ color: CONFIG.colors.secondary, borderColor: `${CONFIG.colors.secondary}4D`, backgroundColor: `${CONFIG.colors.secondary}33` }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold tracking-wider uppercase"
            >
              <span style={{ backgroundColor: CONFIG.colors.secondary }} className="w-2 h-2 rounded-full animate-pulse"></span>
              Protocolo Exclusivo de Emagrecimento
            </div>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
              Não é apenas perder peso. <br/>
              <span style={{ backgroundImage: `linear-gradient(to right, ${CONFIG.colors.secondary}, #ffffff)` }} className="text-transparent bg-clip-text">
                É projetar sua longevidade.
              </span>
            </h1>
            
            <p className="text-lg text-slate-200 leading-relaxed font-light max-w-lg">
              Cardiologia, Nutrologia e Nutrição unidas em uma avaliação de 90 minutos. 
              Um olhar clínico, metabólico e comportamental para transformar sua saúde de forma definitiva.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <CTAButton 
                text="Quero agendar minha avaliação" 
                subtext="Vagas limitadas para este mês"
                onClick={openWhatsapp} // Alterado para abrir WhatsApp
              />
            </div>
            
            <div className="pt-8 flex items-center gap-6 text-sm text-slate-300">
              {['Análise 360º', 'Ultrassom BodyMetryx', 'Exames Laboratoriais'].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <CheckCircle2 style={{ color: CONFIG.colors.secondary }} size={18} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* --- Problema vs Solução --- */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Por que dietas genéricas falham?</h2>
            <p className="text-slate-600 text-lg">
              O tratamento da obesidade exige mais do que força de vontade. Exige o entendimento da sua biologia, 
              do seu metabolismo e do seu comportamento. Sem investigar a raiz, o efeito sanfona é inevitável.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-slate-50 p-8 rounded-2xl hover:shadow-lg transition-shadow border border-slate-100">
              <div style={{ backgroundColor: `${CONFIG.colors.primary}1A`, color: CONFIG.colors.primary }} className="w-12 h-12 rounded-xl flex items-center justify-center mb-6">
                <Activity size={24} />
              </div>
              <h3 className="text-xl font-bold mb-3">Visão Médica</h3>
              <p className="text-slate-600">
                Dr. Robson investiga questões hormonais, metabólicas e cardiovasculares que podem estar "travando" seu emagrecimento.
              </p>
            </div>

            <div className="bg-slate-50 p-8 rounded-2xl hover:shadow-lg transition-shadow border border-slate-100">
              <div style={{ backgroundColor: `${CONFIG.colors.secondary}1A`, color: CONFIG.colors.secondary }} className="w-12 h-12 rounded-xl flex items-center justify-center mb-6">
                <Apple size={24} />
              </div>
              <h3 className="text-xl font-bold mb-3">Estratégia Nutricional</h3>
              <p className="text-slate-600">
                Nutri Clara Maria traduz a ciência em pratos reais, adaptando a dieta à sua rotina, preferências e perfil comportamental.
              </p>
            </div>

            <div style={{ backgroundColor: CONFIG.colors.primary }} className="text-white p-8 rounded-2xl shadow-xl transform md:-translate-y-4 relative overflow-hidden">
              <div style={{ backgroundColor: `${CONFIG.colors.secondary}33` }} className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl -mr-20 -mt-20"></div>
              <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mb-6 relative z-10">
                <UserCheck size={24} style={{ color: CONFIG.colors.secondary }} />
              </div>
              <h3 className="text-xl font-bold mb-3 relative z-10">A Integração</h3>
              <p className="text-slate-300 relative z-10">
                Você não é fatiado em pedaços. Nossa consulta é conjunta. Analisamos, discutimos e planejamos <b>juntos</b> com você.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- A Jornada --- */}
      <section id="o-metodo" className="py-20 bg-slate-50 overflow-hidden">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900">Como funciona nossa Jornada</h2>
            <p className="text-slate-500 mt-4">Um processo desenhado para não deixar pontas soltas.</p>
          </div>

          <div className="relative">
            <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -translate-y-1/2 z-0"></div>

            <div className="grid md:grid-cols-4 gap-8 relative z-10">
              {[
                { icon: FileText, title: "Pré-Consulta", desc: "Dr. Robson solicita exames laboratoriais. Você recebe questionários sobre comportamento e saúde." },
                { icon: ScanLine, title: "Tecnologia", desc: "No consultório, realizamos Bioimpedância e Ultrassom Biometryx para mapear sua composição." },
                { icon: Clock, title: "A Consulta (90min)", desc: "Análise de exames, exame clínico e discussão conjunta. Tempo de qualidade para ouvir você." },
                { icon: Activity, title: "O Plano", desc: "Protocolo personalizado, medicamentoso (se necessário) e nutricional, focado em adesão." }
              ].map((step, idx) => (
                <div key={idx} className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 relative group hover:-translate-y-2 transition-transform duration-300">
                  <div style={{ backgroundColor: idx === 2 ? CONFIG.colors.secondary : CONFIG.colors.primary }} className="absolute -top-5 left-1/2 -translate-x-1/2 w-10 h-10 text-white rounded-full flex items-center justify-center font-bold shadow-md border-4 border-slate-50 transition-colors">
                    {idx + 1}
                  </div>
                  <div className="mt-6 text-center">
                    <step.icon style={{ color: idx === 2 ? CONFIG.colors.secondary : CONFIG.colors.primary }} className="w-8 h-8 mx-auto mb-3 transition-colors" />
                    <h3 className="font-bold text-lg mb-2">{step.title}</h3>
                    <p className="text-sm text-slate-600">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* --- Destaque Tecnológico --- */}
      <section id="diferenciais" style={{ backgroundColor: CONFIG.colors.primary }} className="py-20 text-white relative overflow-hidden">
        <div style={{ backgroundColor: `${CONFIG.colors.secondary}26` }} className="absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3"></div>
        
        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Não adivinhamos.<br/>Nós medimos.</h2>
            <p className="text-slate-300 text-lg leading-relaxed max-w-2xl mx-auto">
              O peso na balança é apenas um número. Para tratar obesidade com seriedade, precisamos ver o que acontece por dentro. Utilizamos tecnologia de ponta na própria consulta.
            </p>
          </div>
            
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {[
              { icon: ScanLine, title: "Ultrassom BodyMetryx", desc: "Tecnologia de ultrassom que \"escaneia\" sua composição corporal, permitindo visualizar a espessura da gordura e do músculo. Capaz de identificar e acompanhar evolução do Lipedema, bem como qualidade do músculo." },
              { icon: Activity, title: "Bioimpedância", desc: "Análise rápida que quantifica percentual de gordura, massa muscular, água corporal, massa óssea e taxa metabólica basal." }
            ].map((tech, idx) => (
              <div key={idx} className="bg-white/5 p-8 rounded-2xl border border-white/10 hover:border-white/20 transition-all hover:-translate-y-1">
                <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-left gap-6">
                  <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center shrink-0">
                    <tech.icon size={32} style={{ color: CONFIG.colors.secondary }} />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">{tech.title}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">{tech.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- Especialistas --- */}
      <section id="especialistas" className="py-20 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900">Quem cuidará de você</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-12 max-w-5xl mx-auto">
            {/* Dr Robson */}
            <div className="flex flex-col items-center text-center md:items-start md:text-left">
              <div 
                onClick={() => openLink(CONFIG.links.instagramRobson)}
                style={{ borderColor: CONFIG.colors.primary }} 
                className="w-48 h-48 rounded-full overflow-hidden mb-6 border-4 shadow-lg relative group cursor-pointer"
              >
                <img src={CONFIG.images.drRobson} alt="Dr. Robson Chamon" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                   <Instagram className="text-white" size={32} />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                Dr. Robson Chamon
              </h3>
              <span style={{ color: CONFIG.colors.secondary }} className="font-semibold mb-4">Cardiologista e Pós-graduado em Nutrologia</span>
              <p className="text-slate-600 leading-relaxed">
                Com um olhar clínico apurado para a saúde cardiovascular e metabólica, o Dr. Robson garante a segurança do seu processo de emagrecimento.
              </p>
            </div>

            {/* Nutri Clara */}
            <div className="flex flex-col items-center text-center md:items-start md:text-left">
              <div 
                onClick={() => openLink(CONFIG.links.instagramClara)}
                style={{ borderColor: CONFIG.colors.secondary }} 
                className="w-48 h-48 rounded-full overflow-hidden mb-6 border-4 shadow-lg relative group cursor-pointer"
              >
                 <img src={CONFIG.images.nutriClara} alt="Dra. Clara Maria" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                 <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                   <Instagram className="text-white" size={32} />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Clara Maria</h3>
              <span style={{ color: CONFIG.colors.secondary }} className="font-semibold mb-4">Nutricionista Especialista em Emagrecimento</span>
              <p className="text-slate-600 leading-relaxed">
                Especialista em traduzir necessidades metabólicas em comida de verdade. Clara foca em emagrecimento saudável e sustentável.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- Seção de Identificação --- */}
      <section className="py-20 bg-slate-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-6">Este protocolo é para você que...</h2>
              <ul className="space-y-4">
                {[
                  "Já tentou diversas dietas e volta a ganhar peso (efeito sanfona).",
                  "Sente cansaço excessivo, indisposição ou alterações de humor.",
                  "Busca um emagrecimento seguro, acompanhado por médicos.",
                  "Precisa controlar colesterol, glicose ou pressão alta.",
                  "Quer envelhecer com autonomia e vitalidade."
                ].map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <CheckCircle2 style={{ color: CONFIG.colors.secondary }} className="shrink-0 mt-1" size={20} />
                    <span className="text-slate-700 text-lg">{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <CTAButton onClick={openWhatsapp} text="Sim, eu me identifico" /> {/* Alterado para abrir WhatsApp */}
              </div>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-md border-t-4" style={{ borderColor: CONFIG.colors.secondary }}>
              <h3 className="text-xl font-bold text-slate-900 mb-4">O que inclui o Tratamento:</h3>
              <div className="space-y-4 divide-y divide-slate-100">
                <div className="pt-2">
                  <span className="font-semibold block text-slate-800">Análise Prévia</span>
                  <span className="text-sm text-slate-500">Solicitação e leitura de exames laboratoriais + Questionários de personalidade.</span>
                </div>
                <div className="pt-4">
                  <span className="font-semibold block text-slate-800">Consulta Presencial (90min)</span>
                  <span className="text-sm text-slate-500">Com Dr. Robson e Clara Maria simultaneamente.</span>
                </div>
                <div className="pt-4">
                  <span className="font-semibold block text-slate-800">Tecnologia</span>
                  <span className="text-sm text-slate-500">Bioimpedância e Ultrassom Biometryx inclusos.</span>
                </div>
                <div className="pt-4">
                  <span className="font-semibold block text-slate-800">Plano de Ação</span>
                  <span className="text-sm text-slate-500">Planejamento alimentar, prescrições e metas definidas.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- FAQ e Contato --- */}
      <section id="faq" className="py-20 bg-white">
        <div className="container mx-auto px-4 md:px-6 max-w-3xl">
          <h2 className="text-3xl font-bold text-center text-slate-900 mb-12">Perguntas Frequentes</h2>
          <div className="space-y-2">
            {[
              { q: "Aceitam convênio médico?", a: "O atendimento é particular para garantir a duração de 90 minutos. Emitimos nota fiscal para reembolso." },
              { q: "Preciso levar exames?", a: "Sim. O Dr. Robson solicitará exames iniciais antes da consulta." },
              { q: "Onde é o consultório?", a: "Entre em contato pelo WhatsApp para receber a localização exata." }
            ].map((faq, i) => (
              <AccordionItem 
                key={i}
                question={faq.q}
                answer={faq.a}
                isOpen={openFaqIndex === i}
                onClick={() => toggleFaq(i)}
              />
            ))}
          </div>
        </div>
      </section>

      <section id="contato" style={{ backgroundColor: CONFIG.colors.primary }} className="py-20 text-white relative overflow-hidden">
        <div style={{ backgroundColor: `${CONFIG.colors.secondary}26` }} className="absolute bottom-0 left-0 w-96 h-96 rounded-full blur-3xl -translate-x-1/3 translate-y-1/3"></div>
        <div className="container mx-auto px-4 md:px-6 text-center relative z-10">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">Pronto para iniciar sua transformação?</h2>
          <p className="text-slate-300 text-lg mb-10 max-w-2xl mx-auto">
            Dê o primeiro passo para uma vida mais leve e longa.
          </p>
          
          <div className="flex flex-col md:flex-row justify-center items-center gap-6 mb-12">
             <button 
               onClick={openWhatsapp}
               style={{ backgroundColor: "#25D366", boxShadow: `0 10px 15px -3px #25D3664D` }}
               className="flex items-center gap-3 text-white px-8 py-4 rounded-full text-lg font-bold transition-all transform hover:scale-105 shadow-lg hover:bg-green-600"
             >
               <Phone size={24} />
               Agendar via WhatsApp
             </button>
          </div>

          <div className="flex flex-col md:flex-row justify-center gap-8 text-slate-400 text-sm">
             <button 
               onClick={() => openLink(CONFIG.links.maps)}
               className="flex items-center justify-center gap-2 hover:text-white transition-colors"
             >
               <MapPin size={18} style={{ color: CONFIG.colors.secondary }} />
               <span>Localização Premium</span>
             </button>
             <button 
               onClick={() => openLink(CONFIG.links.instagramRobson)}
               className="flex items-center justify-center gap-2 hover:text-white transition-colors"
             >
               <Instagram size={18} style={{ color: CONFIG.colors.secondary }} />
               <span>@dr.robsonchamon</span>
             </button>
             <button 
               onClick={() => openLink(CONFIG.links.instagramClara)}
               className="flex items-center justify-center gap-2 hover:text-white transition-colors"
             >
               <Instagram size={18} style={{ color: CONFIG.colors.secondary }} />
               <span>@nutriclaramn</span>
             </button>
          </div>
        </div>
      </section>

      <footer className="bg-slate-950 py-12 border-t border-slate-900">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <img src={CONFIG.images.logo} alt="Logo Rodapé" className="h-16 w-auto mx-auto mb-6 object-contain opacity-90" />
          <p className="text-slate-400 text-sm">&copy; {new Date().getFullYear()} Dr. Robson Chamon & Nutri Clara Maria. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
