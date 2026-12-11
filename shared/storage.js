/**
 * Módulo global de perfil do jogador e ranking, compartilhado entre o portal e os jogos.
 * Exposto em window.Storage. Sem módulos ES/sem build, por isso é pendurado no window.
 */
(function (window) {
    const CHAVE_JOGADOR = 'jm_player';
    const CHAVE_CONTAS = 'jm_contas';
    const MAX_RANKING = 20;

    const UF_BRASIL = [
        { sigla: 'AC', nome: 'Acre' },
        { sigla: 'AL', nome: 'Alagoas' },
        { sigla: 'AP', nome: 'Amapá' },
        { sigla: 'AM', nome: 'Amazonas' },
        { sigla: 'BA', nome: 'Bahia' },
        { sigla: 'CE', nome: 'Ceará' },
        { sigla: 'DF', nome: 'Distrito Federal' },
        { sigla: 'ES', nome: 'Espírito Santo' },
        { sigla: 'GO', nome: 'Goiás' },
        { sigla: 'MA', nome: 'Maranhão' },
        { sigla: 'MT', nome: 'Mato Grosso' },
        { sigla: 'MS', nome: 'Mato Grosso do Sul' },
        { sigla: 'MG', nome: 'Minas Gerais' },
        { sigla: 'PA', nome: 'Pará' },
        { sigla: 'PB', nome: 'Paraíba' },
        { sigla: 'PR', nome: 'Paraná' },
        { sigla: 'PE', nome: 'Pernambuco' },
        { sigla: 'PI', nome: 'Piauí' },
        { sigla: 'RJ', nome: 'Rio de Janeiro' },
        { sigla: 'RN', nome: 'Rio Grande do Norte' },
        { sigla: 'RS', nome: 'Rio Grande do Sul' },
        { sigla: 'RO', nome: 'Rondônia' },
        { sigla: 'RR', nome: 'Roraima' },
        { sigla: 'SC', nome: 'Santa Catarina' },
        { sigla: 'SP', nome: 'São Paulo' },
        { sigla: 'SE', nome: 'Sergipe' },
        { sigla: 'TO', nome: 'Tocantins' }
    ];

    function getJogador() {
        try {
            const bruto = localStorage.getItem(CHAVE_JOGADOR);
            return bruto ? JSON.parse(bruto) : null;
        } catch (e) {
            console.error('Erro ao ler jogador:', e);
            return null;
        }
    }

    function salvarJogador(dados) {
        localStorage.setItem(CHAVE_JOGADOR, JSON.stringify(dados));
    }

    function limparJogador() {
        localStorage.removeItem(CHAVE_JOGADOR);
    }

    function exigirJogador() {
        if (!getJogador()) {
            window.location.href = '../index.html';
            return false;
        }
        return true;
    }

    function getContas() {
        try {
            const bruto = localStorage.getItem(CHAVE_CONTAS);
            return bruto ? JSON.parse(bruto) : [];
        } catch (e) {
            console.error('Erro ao ler contas:', e);
            return [];
        }
    }

    function encontrarConta(contas, nome) {
        const alvo = nome.trim().toLowerCase();
        return contas.find(c => c.nome.trim().toLowerCase() === alvo);
    }

    /**
     * Cria uma nova conta (nome, senha, serie, escola, cidade, estado) e já efetua o login.
     * Falha se já existir uma conta com o mesmo nome (comparação case-insensitive).
     */
    function registrar(dados) {
        const contas = getContas();
        if (encontrarConta(contas, dados.nome)) {
            return { ok: false, erro: 'Já existe um cadastro com esse nome. Use "Logar" para entrar.' };
        }

        contas.push({
            nome: dados.nome.trim(),
            senha: dados.senha,
            serie: dados.serie,
            escola: dados.escola,
            cidade: dados.cidade,
            estado: dados.estado
        });
        localStorage.setItem(CHAVE_CONTAS, JSON.stringify(contas));

        salvarJogador({
            nome: dados.nome.trim(),
            serie: dados.serie,
            escola: dados.escola,
            cidade: dados.cidade,
            estado: dados.estado
        });
        return { ok: true };
    }

    /**
     * Autentica por nome + senha contra as contas cadastradas e, se válido, efetua o login.
     */
    function login(nome, senha) {
        const conta = encontrarConta(getContas(), nome);
        if (!conta) {
            return { ok: false, erro: 'Usuário não encontrado. Cadastre-se primeiro.' };
        }
        if (conta.senha !== senha) {
            return { ok: false, erro: 'Senha incorreta.' };
        }

        salvarJogador({
            nome: conta.nome,
            serie: conta.serie,
            escola: conta.escola,
            cidade: conta.cidade,
            estado: conta.estado
        });
        return { ok: true };
    }

    function chaveRanking(jogo) {
        return 'jm_ranking_' + jogo;
    }

    function getRanking(jogo) {
        try {
            const bruto = localStorage.getItem(chaveRanking(jogo));
            return bruto ? JSON.parse(bruto) : [];
        } catch (e) {
            console.error('Erro ao ler ranking de ' + jogo + ':', e);
            return [];
        }
    }

    function salvarPontuacao(jogo, pontuacao, extra) {
        const jogador = getJogador();
        if (!jogador) return;

        const entrada = Object.assign({
            nome: jogador.nome,
            serie: jogador.serie,
            escola: jogador.escola,
            cidade: jogador.cidade,
            estado: jogador.estado,
            pontuacao: pontuacao
        }, extra || {});

        const ranking = getRanking(jogo);
        ranking.push(entrada);
        ranking.sort((a, b) => b.pontuacao - a.pontuacao);

        try {
            localStorage.setItem(chaveRanking(jogo), JSON.stringify(ranking.slice(0, MAX_RANKING)));
        } catch (e) {
            console.error('Erro ao salvar ranking de ' + jogo + ':', e);
        }
    }

    window.Storage = {
        UF_BRASIL,
        getJogador,
        salvarJogador,
        limparJogador,
        exigirJogador,
        registrar,
        login,
        getRanking,
        salvarPontuacao
    };
})(window);
