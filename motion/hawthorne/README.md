# Hawthorne Motion — pipeline offline

Este pacote gera a apresentação estática usada pela landing sem levar ferramentas de captura ou render para o bundle do visitante.

## Fontes e autenticidade

- Código-fonte visual: `hawthorne-app` no SHA `5709f8fbb79b01f57f91a9351eb3c45320dd52b9`.
- Componentes centrais: `TodayView`, `BottomNav`, `ProgressView`, `MealPlanView`, `LinhaRetaView` e `LinhaRetaGlucoseChart`.
- Identidade: logos oficiais em `/Users/lolaclawdbot/lola/hawthorne-brand/assets/logos/`.
- Dados: fixture sintético `demo-patient`, nome visível `Paciente demonstrativo` e watermark permanente.
- Rede: a captura bloqueia qualquer origem fora do servidor Vite local e registra `production_network_requests: 0`.

O script cria um worktree descartável em `/tmp` no SHA fixado, substitui apenas a entry e o contexto de autenticação daquele worktree por um harness sintético, captura as quatro telas e remove o worktree. Os repositórios Hawthorne originais não recebem escrita.

## Reproduzir

Pré-requisitos locais: Node 22+, Chrome, `ffmpeg`, `ffprobe` e `cwebp`.

```bash
npm run motion:hawthorne:capture
npm run motion:hawthorne:render
npm run verify:media
```

`capture.mjs` produz os WebPs auditáveis em `motion/hawthorne/public/screens/` e `out/capture-report.json`. `render.mjs` gera uma timeline determinística de 900 frames, codifica MP4 H.264/AAC e WebM VP9/Opus em 1280×720/30 fps e publica apenas os outputs web, poster e manifesto em `public/hawthorne/`.

Para reduzir custo de reprodução, o compositor amostra a timeline visual a 15 fps e repete cada quadro uma vez na codificação final de 30 fps. As transições são lentas/editoriais e foram revisadas no vídeo final; essa decisão está declarada no manifesto.

## Áudio original

`render.mjs` sintetiza a faixa `Hawthorne Ambient — Procedural Original` do zero: pad aditivo, pulso discreto a 92 BPM, data ticks harmônicos e chimes de cena. Não existem samples, música comercial, gravação de terceiros ou output de modelo. O pipeline aplica master aproximado em -18 LUFS e limita pico abaixo de -1 dBTP; a verificação falha se o áudio estiver silencioso.

## Material publicado e material de auditoria

O navegador recebe somente:

- `hawthorne-motion-poster.webp`;
- `hawthorne-motion-720.webm`;
- `hawthorne-motion-720.mp4`;
- `asset-manifest.json`.

Capturas, fixture, logos-fonte e scripts permanecem no pacote offline. Remotion e dependências de captura não entram no build Vite.

## Rollback

Remova a seção/player do `App.jsx` e restaure a seção estática anterior, ou redeploye o commit anterior da branch de preview. Os arquivos em `public/hawthorne/` são independentes da Lola, do WhatsApp, do CRM e das APIs.
