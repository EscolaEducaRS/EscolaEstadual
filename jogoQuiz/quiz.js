// Guarda de acesso: sem perfil cadastrado, volta para o portal
if (Storage.exigirJogador()) {

    const nomeUsuario = Storage.getJogador().nome;
    document.getElementById('saudacao').innerText = `Olá, ${nomeUsuario}! Prepare-se para o desafio.`;

    const PONTOS_POR_NIVEL = { facil: 10, medio: 15, dificil: 20 };
    const DURACAO_RODADA = 60;

    let respostaCorreta;
    let nivelAtual;
    let pontuacao = 0;
    let acertos = 0;
    let tempoRestante = DURACAO_RODADA;
    let timerId = null;

    function iniciarJogo(nivel) {
        nivelAtual = nivel;
        pontuacao = 0;
        acertos = 0;
        tempoRestante = DURACAO_RODADA;

        document.getElementById('seletor-dificuldade').style.display = 'none';
        document.getElementById('area-pergunta').style.display = 'block';
        document.getElementById('overlay-resultado').style.display = 'none';
        atualizarTimer();

        clearInterval(timerId);
        timerId = setInterval(() => {
            tempoRestante--;
            atualizarTimer();
            if (tempoRestante <= 0) {
                finalizarRodada();
            }
        }, 1000);

        gerarPergunta(nivel);
    }

    function atualizarTimer() {
        document.getElementById('timer').innerText = `⏱ ${tempoRestante}s`;
    }

    function gerarPergunta(nivel) {
        let n1, n2, operador;

        // Configuração dos níveis de dificuldade
        if (nivel === 'facil') {
            n1 = Math.floor(Math.random() * 10) + 1;
            n2 = Math.floor(Math.random() * 10) + 1;
            operador = '+';
            respostaCorreta = n1 + n2;
        } else if (nivel === 'medio') {
            n1 = Math.floor(Math.random() * 50) + 10;
            n2 = Math.floor(Math.random() * 50) + 10;
            operador = '-';
            respostaCorreta = n1 - n2;
        } else {
            n1 = Math.floor(Math.random() * 12) + 2;
            n2 = Math.floor(Math.random() * 10) + 2;
            operador = 'x';
            respostaCorreta = n1 * n2;
        }

        document.getElementById('calculo').innerText = `${n1} ${operador} ${n2}`;
        document.getElementById('zona-resposta').innerText = "?";
        document.getElementById('feedback').innerText = "";

        criarAlternativas(respostaCorreta);
    }

    function criarAlternativas(correta) {
        const container = document.getElementById('opcoes-container');
        container.innerHTML = "";

        // Cria 4 opções (1 correta e 3 aleatórias)
        let escolhas = [correta];
        while (escolhas.length < 4) {
            let erro = correta + (Math.floor(Math.random() * 10) - 5);
            if (!escolhas.includes(erro)) escolhas.push(erro);
        }

        // Embaralha as opções
        escolhas.sort(() => Math.random() - 0.5);

        escolhas.forEach(valor => {
            const div = document.createElement('div');
            div.className = "alternativa";
            div.innerText = valor;
            div.draggable = true;
            div.ondragstart = (event) => event.dataTransfer.setData("text", event.target.innerText);
            container.appendChild(div);
        });
    }

    // Funções de Drag and Drop
    function permitirSoltar(event) {
        event.preventDefault();
    }

    function soltar(event) {
        event.preventDefault();
        const dadoArrastado = event.dataTransfer.getData("text");
        const zona = document.getElementById('zona-resposta');
        zona.innerText = dadoArrastado;

        verificarResposta(parseInt(dadoArrastado));
    }

    function verificarResposta(palpite) {
        const feedback = document.getElementById('feedback');
        if (palpite === respostaCorreta) {
            acertos++;
            pontuacao += PONTOS_POR_NIVEL[nivelAtual];
            feedback.innerText = "🎉 Parabéns, " + nomeUsuario + "! Você acertou!";
            feedback.style.color = "green";
            setTimeout(() => {
                if (tempoRestante > 0) gerarPergunta(nivelAtual);
            }, 700);
        } else {
            feedback.innerText = "Ops! Tente novamente.";
            feedback.style.color = "red";
            document.getElementById('zona-resposta').innerText = "?";
        }
    }

    function finalizarRodada() {
        clearInterval(timerId);
        document.getElementById('area-pergunta').style.display = 'none';

        Storage.salvarPontuacao('quiz', pontuacao, { acertos, nivel: nivelAtual });

        document.getElementById('res-acertos').innerText = acertos;
        document.getElementById('res-pontuacao').innerText = pontuacao;
        document.getElementById('overlay-resultado').style.display = 'flex';
    }

    document.getElementById('btn-jogar-novamente').onclick = () => {
        document.getElementById('overlay-resultado').style.display = 'none';
        document.getElementById('seletor-dificuldade').style.display = 'block';
    };

    document.getElementById('btn-voltar-portal').onclick = () => window.location.href = '../index.html';
    document.getElementById('btn-voltar-portal-resultado').onclick = () => window.location.href = '../index.html';

    // Expostas para os atributos onclick/ondrop/ondragover do HTML
    window.iniciarJogo = iniciarJogo;
    window.permitirSoltar = permitirSoltar;
    window.soltar = soltar;
}
