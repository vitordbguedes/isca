# 0003. Texto compartilhado chega por POST

**Contexto.** No Android, o app instalado pode receber o texto de outro app. O jeito simples põe o texto no endereço da página.

**Opções.** GET com o texto no endereço; POST tratado pelo service worker.

**Decisão.** POST. O service worker guarda o texto por um instante e a página o apaga ao ler.

**Consequência.** A mensagem não aparece no histórico nem no registro de acesso da hospedagem. Só funciona com o app instalado.
