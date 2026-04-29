// ========== VARIÁVEIS GLOBAIS ==========
let usuarioLogado = null;
let semanas = [];
let semanaAtual = -1;
let planejamentos = {};
let horarioProfessor = {};
let dadosContextoIA = { semana: null, dia: null, aula: null };

// ========== ELEMENTOS DO DOM ==========
const telaLogin = document.getElementById('telaLogin');
const appPrincipal = document.getElementById('appPrincipal');
const loginForm = document.getElementById('loginForm');
const cadastroForm = document.getElementById('cadastroForm');
const recuperacaoForm = document.getElementById('recuperacaoForm');
const novaSenhaForm = document.getElementById('novaSenhaForm');
const btnAdmin = document.getElementById('btnAdmin');

// ========== CONSTANTES ==========
const SUPER_USUARIO = {
    usuario: "coordenacao",
    senha: "sesi@2026",
    nome: "Coordenação Pedagógica",
    email: "coordenacao@escola.com",
    tipo: "superuser"
};

const DISCIPLINAS = [
    { id: "biologia", nome: "Biologia", icone: "🧬" },
    { id: "biohackeria", nome: "Biohackeria", icone: "🔬" },
    { id: "projetos_livres", nome: "Projetos Livres", icone: "💡" },
    { id: "robotica", nome: "Robótica", icone: "🤖" },
    { id: "apps_games", nome: "Apps e Games", icone: "🎮" },
    { id: "iniciacao_cientifica", nome: "Iniciação Científica", icone: "🔍" },
    { id: "outra", nome: "Outra", icone: "📝" }
];

const TURMAS = ['101', '102', '201', '202', '301', '302'];

const HORARIOS = [
    "07:15 - 08:00",
    "08:00 - 08:45",
    "08:45 - 09:30",
    "09:30 - 10:15",
    "10:30 - 11:15",
    "11:15 - 12:00",
    "12:00 - 12:45"
];

const DIAS_SEMANA_COMPLETO = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'];
const DIAS_SEMANA = ['SEG', 'TER', 'QUA', 'QUI', 'SEX'];

// ========== UTILITÁRIOS ==========

// [FIX] Bug de fuso horário: new Date("YYYY-MM-DD") interpreta como UTC, o que no
// Brasil (UTC-3) resulta no dia anterior. Adicionamos T00:00:00 para forçar hora local.
function parseDateLocal(dataISO) {
    if (!dataISO) return null;
    return new Date(dataISO + 'T00:00:00');
}

// [FIX] Mesma correção aplicada ao formatarDataDOC
function formatarDataDOC(data) {
    if (!data) return '';
    const d = (typeof data === 'string') ? parseDateLocal(data) : new Date(data);
    const dia = d.getDate().toString().padStart(2, '0');
    const mes = (d.getMonth() + 1).toString().padStart(2, '0');
    const ano = d.getFullYear();
    return dia + '/' + mes + '/' + ano;
}

// [FIX] Leitura segura do localStorage com try/catch para dados corrompidos
function lsGet(chave) {
    try {
        const val = localStorage.getItem(chave);
        return val ? JSON.parse(val) : null;
    } catch (e) {
        console.warn('Erro ao ler localStorage[' + chave + ']:', e);
        return null;
    }
}

function lsSet(chave, valor) {
    try {
        localStorage.setItem(chave, JSON.stringify(valor));
    } catch (e) {
        console.warn('Erro ao gravar localStorage[' + chave + ']:', e);
    }
}

// [FIX] Helper para encontrar nome de disciplina via find() em vez de forEach com reatribuição de let
function getNomeDisciplina(id) {
    const disc = DISCIPLINAS.find(function(d) { return d.id === id; });
    return disc ? disc.nome : '';
}

// ========== FUNÇÕES DE LOGIN ==========
function mostrarLogin() {
    if (!loginForm || !cadastroForm || !recuperacaoForm || !novaSenhaForm) return;
    loginForm.classList.remove('hidden');
    cadastroForm.classList.add('hidden');
    recuperacaoForm.classList.add('hidden');
    novaSenhaForm.classList.add('hidden');
}

function mostrarCadastro() {
    if (!loginForm || !cadastroForm || !recuperacaoForm || !novaSenhaForm) return;
    loginForm.classList.add('hidden');
    cadastroForm.classList.remove('hidden');
    recuperacaoForm.classList.add('hidden');
    novaSenhaForm.classList.add('hidden');
}

function mostrarRecuperacao() {
    if (!loginForm || !cadastroForm || !recuperacaoForm || !novaSenhaForm) return;
    loginForm.classList.add('hidden');
    cadastroForm.classList.add('hidden');
    recuperacaoForm.classList.remove('hidden');
    novaSenhaForm.classList.add('hidden');
}

function mostrarNovaSenha() {
    if (!loginForm || !cadastroForm || !recuperacaoForm || !novaSenhaForm) return;
    loginForm.classList.add('hidden');
    cadastroForm.classList.add('hidden');
    recuperacaoForm.classList.add('hidden');
    novaSenhaForm.classList.remove('hidden');
}

function fazerLogin() {
    try {
        const usuario = document.getElementById('loginUsuario').value.trim();
        const senha = document.getElementById('loginSenha').value;
        
        if (!usuario || !senha) {
            alert('Preencha usuário e senha');
            return;
        }
        
        if (usuario === SUPER_USUARIO.usuario && senha === SUPER_USUARIO.senha) {
            usuarioLogado = {
                nome: SUPER_USUARIO.nome,
                usuario: SUPER_USUARIO.usuario,
                email: SUPER_USUARIO.email,
                tipo: SUPER_USUARIO.tipo
            };
            lsSet('usuarioLogado', usuarioLogado);
            iniciarAplicacao();
            return;
        }
        
        // [FIX] Usa lsGet para leitura segura com try/catch
        const dadosUsuario = lsGet('usuario_' + usuario);
        if (!dadosUsuario) {
            alert('Usuário não encontrado');
            return;
        }
        
        const senhaUsuario = localStorage.getItem('senha_' + usuario);
        
        if (!senhaUsuario || senhaUsuario !== senha) {
            alert('Senha incorreta');
            return;
        }
        
        usuarioLogado = dadosUsuario;
        usuarioLogado.tipo = "professor";
        
        const lembrar = document.getElementById('lembrarUsuario').checked;
        if (lembrar) {
            localStorage.setItem('usuarioLembrado', usuario);
        } else {
            localStorage.removeItem('usuarioLembrado');
        }
        
        lsSet('usuarioLogado', usuarioLogado);
        iniciarAplicacao();
        
    } catch (error) {
        alert('Erro: ' + error.message);
    }
}

function fazerCadastro() {
    try {
        const nome = document.getElementById('cadastroNome').value.trim();
        const usuario = document.getElementById('cadastroUsuario').value.trim();
        const email = document.getElementById('cadastroEmail').value.trim();
        const senha = document.getElementById('cadastroSenha').value;
        const confirmarSenha = document.getElementById('cadastroConfirmarSenha').value;
        const termos = document.getElementById('termosUso').checked;
        
        if (!nome || !usuario || !email || !senha || !confirmarSenha) {
            alert('Preencha todos os campos');
            return;
        }
        
        if (usuario === SUPER_USUARIO.usuario) {
            alert('Este nome de usuário é reservado para a coordenação');
            return;
        }
        
        if (senha.length < 6) {
            alert('A senha deve ter pelo menos 6 caracteres');
            return;
        }
        
        if (senha !== confirmarSenha) {
            alert('As senhas não coincidem');
            return;
        }
        
        if (!termos) {
            alert('Aceite os termos de uso');
            return;
        }
        
        if (localStorage.getItem('usuario_' + usuario)) {
            alert('Este usuário já está cadastrado');
            return;
        }
        
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('usuario_')) {
                const userData = lsGet(key);
                if (userData && userData.email === email) {
                    alert('Este email já está cadastrado');
                    return;
                }
            }
        }
        
        const novoUsuario = { 
            nome: nome, 
            usuario: usuario, 
            email: email,
            tipo: "professor",
            dataCadastro: new Date().toISOString()
        };
        
        lsSet('usuario_' + usuario, novoUsuario);
        localStorage.setItem('senha_' + usuario, senha);
        
        usuarioLogado = novoUsuario;
        lsSet('usuarioLogado', usuarioLogado);
        
        iniciarAplicacao();
        alert('Conta criada com sucesso!');
        
    } catch (error) {
        alert('Erro no cadastro: ' + error.message);
    }
}

function iniciarRecuperacao() {
    try {
        const email = document.getElementById('recuperacaoEmail').value.trim();
        const usuario = document.getElementById('recuperacaoUsuario').value.trim();
        
        if (!email || !usuario) {
            alert('Preencha todos os campos');
            return;
        }
        
        const dadosUsuario = lsGet('usuario_' + usuario);
        if (!dadosUsuario) {
            alert('Usuário não encontrado');
            return;
        }
        
        if (dadosUsuario.email !== email) {
            alert('Email não corresponde ao cadastrado para este usuário');
            return;
        }
        
        const codigo = Math.random().toString(36).substring(2, 8).toUpperCase();
        const expiracao = Date.now() + 3600000;
        
        lsSet('recuperacao_' + usuario, {
            codigo: codigo,
            expiracao: expiracao,
            usuario: usuario
        });
        
        alert('Código de recuperação (simulação): ' + codigo + '\n\nEm produção, este código seria enviado para: ' + email);
        
        mostrarNovaSenha();
        
    } catch (error) {
        alert('Erro: ' + error.message);
    }
}

function definirNovaSenha() {
    try {
        const codigo = document.getElementById('codigoVerificacao').value.trim().toUpperCase();
        const novaSenha = document.getElementById('novaSenha').value;
        const confirmarNovaSenha = document.getElementById('confirmarNovaSenha').value;
        
        if (!codigo || !novaSenha || !confirmarNovaSenha) {
            alert('Preencha todos os campos');
            return;
        }
        
        if (novaSenha.length < 6) {
            alert('A senha deve ter pelo menos 6 caracteres');
            return;
        }
        
        if (novaSenha !== confirmarNovaSenha) {
            alert('As senhas não coincidem');
            return;
        }
        
        let usuarioRecuperacao = null;
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('recuperacao_')) {
                const dados = lsGet(key);
                if (dados && dados.codigo === codigo && dados.expiracao > Date.now()) {
                    usuarioRecuperacao = dados.usuario;
                    break;
                }
            }
        }
        
        if (!usuarioRecuperacao) {
            alert('Código inválido ou expirado');
            return;
        }
        
        localStorage.setItem('senha_' + usuarioRecuperacao, novaSenha);
        localStorage.removeItem('recuperacao_' + usuarioRecuperacao);
        
        alert('Senha alterada com sucesso! Faça login com sua nova senha.');
        mostrarLogin();
        
    } catch (error) {
        alert('Erro: ' + error.message);
    }
}

function fazerLogout() {
    if (confirm('Deseja realmente sair?')) {
        localStorage.removeItem('usuarioLogado');
        window.location.reload();
    }
}

// ========== INICIALIZAÇÃO ==========
function iniciarAplicacao() {
    if (!telaLogin || !appPrincipal) return;
    telaLogin.classList.add('hidden');
    appPrincipal.classList.remove('hidden');
    carregarDados();
    setupEventListeners();
    atualizarInterface();
}

function carregarDados() {
    const usuarioSalvo = lsGet('usuarioLogado');
    if (usuarioSalvo) {
        usuarioLogado = usuarioSalvo;
    }
    
    if (usuarioLogado) {
        const planejamentosSalvos = lsGet('planejamentos_' + usuarioLogado.usuario);
        if (planejamentosSalvos) {
            planejamentos = planejamentosSalvos;
        }
        
        const horarioSalvo = lsGet('horarioProfessor_' + usuarioLogado.usuario);
        if (horarioSalvo) {
            horarioProfessor = horarioSalvo;
        }
        
        const dataInicio = localStorage.getItem('dataInicioLetivo_' + usuarioLogado.usuario);
        if (dataInicio && document.getElementById('inicioLetivo')) {
            document.getElementById('inicioLetivo').value = dataInicio;
            setTimeout(function() { gerarSemanas(dataInicio); }, 100);
        }
    }
}

function setupEventListeners() {
    const inicioLetivo = document.getElementById('inicioLetivo');
    const btnHoje = document.getElementById('btnHoje');
    const btnVoltar = document.getElementById('voltar');
    
    if (inicioLetivo) {
        inicioLetivo.addEventListener('change', function() {
            gerarSemanas(this.value);
        });
    }

    if (btnHoje) {
        btnHoje.addEventListener('click', function() {
            const hoje = new Date().toISOString().split('T')[0];
            if (document.getElementById('inicioLetivo')) {
                document.getElementById('inicioLetivo').value = hoje;
                gerarSemanas(hoje);
            }
        });
    }

    if (btnVoltar) {
        btnVoltar.addEventListener('click', function() {
            document.getElementById('paginaAulas').classList.add('hidden');
            document.getElementById('paginaSemanas').classList.remove('hidden');
            // [FIX] Limpa os containers ao voltar para evitar conteúdo residual
            var gs = document.getElementById('gradeSemana');
            var ac = document.getElementById('anotacoesSemanaContainer');
            if (gs) gs.innerHTML = '';
            if (ac) ac.innerHTML = '';
        });
    }
}

function atualizarInterface() {
    if (usuarioLogado && document.getElementById('userCumprimento')) {
        document.getElementById('userCumprimento').textContent = usuarioLogado.nome.split(' ')[0];
    }
    
    if (usuarioLogado && usuarioLogado.tipo === "superuser" && btnAdmin) {
        btnAdmin.classList.remove('hidden');
    } else if (btnAdmin) {
        btnAdmin.classList.add('hidden');
    }
    atualizarStatusHorario();
}

// ========== ADMINISTRAÇÃO ==========
function abrirPainelAdmin() {
    if (!usuarioLogado || usuarioLogado.tipo !== "superuser") {
        alert('Acesso restrito à coordenação');
        return;
    }
    
    const modalHTML = '<div id="modalAdmin" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;justify-content:center;align-items:center;z-index:1000;">' +
        '<div style="background:white;padding:25px;border-radius:10px;max-width:900px;width:90%;max-height:85vh;overflow-y:auto;">' +
        '<h3 style="color:#0047B6;margin-bottom:15px;">⚙️ Painel Administrativo</h3>' +
        '<div id="statsAdmin" style="background:#f8f9fa;padding:15px;border-radius:6px;margin-bottom:15px;"></div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
        '<button onclick="exportarBackup()" style="background:#28a745;color:white;border:none;padding:10px 15px;border-radius:6px;cursor:pointer;">📥 Exportar Backup</button>' +
        '<button onclick="limparDadosInativos()" style="background:#ffc107;color:#212529;border:none;padding:10px 15px;border-radius:6px;cursor:pointer;">🗑️ Limpar Inativos</button>' +
        '</div>' +
        '<div style="margin-top:20px;text-align:right;"><button onclick="fecharModalAdmin()" style="background:#666;color:white;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;">Fechar</button></div>' +
        '</div></div>';
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    carregarStatsAdmin();
}

function carregarStatsAdmin() {
    let totalUsuarios = 0;
    let comHorario = 0;
    let comPlanejamentos = 0;
    
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('usuario_')) totalUsuarios++;
        if (key && key.startsWith('horarioProfessor_')) comHorario++;
        if (key && key.startsWith('planejamentos_')) comPlanejamentos++;
    }
    
    const statsDiv = document.getElementById('statsAdmin');
    if (statsDiv) {
        statsDiv.innerHTML = '<p><strong>Total de usuários:</strong> ' + totalUsuarios + '</p>' +
            '<p><strong>Com horário:</strong> ' + comHorario + '</p>' +
            '<p><strong>Com planejamentos:</strong> ' + comPlanejamentos + '</p>' +
            '<p><strong>Armazenamento:</strong> ' + (JSON.stringify(localStorage).length / 1024).toFixed(2) + ' KB</p>';
    }
}

function exportarBackup() {
    const dados = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) dados[key] = localStorage.getItem(key);
    }
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'backup_' + new Date().toISOString().split('T')[0] + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    alert('Backup exportado!');
}

// [FIX] Coleta as chaves primeiro em array para evitar bug de iteração
// enquanto remove itens do localStorage
function limparDadosInativos() {
    if (!confirm('Remover usuários inativos?')) return;
    let removidos = 0;
    const trintaDias = Date.now() - (30 * 24 * 60 * 60 * 1000);
    
    // Coleta todas as chaves de usuário antes de modificar o localStorage
    const chavesUsuario = [];
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('usuario_')) {
            chavesUsuario.push(key);
        }
    }
    
    chavesUsuario.forEach(function(key) {
        try {
            const user = lsGet(key);
            if (user && user.tipo !== 'superuser') {
                const temHorario = localStorage.getItem('horarioProfessor_' + user.usuario);
                const dataCad = user.dataCadastro ? new Date(user.dataCadastro).getTime() : 0;
                if (!temHorario && dataCad < trintaDias) {
                    localStorage.removeItem(key);
                    localStorage.removeItem('senha_' + user.usuario);
                    localStorage.removeItem('horarioProfessor_' + user.usuario);
                    localStorage.removeItem('planejamentos_' + user.usuario);
                    removidos++;
                }
            }
        } catch(e) { console.error(e); }
    });
    
    alert(removidos + ' registros removidos.');
    carregarStatsAdmin();
}

function fecharModalAdmin() {
    const modal = document.getElementById('modalAdmin');
    if (modal) modal.remove();
}

// ========== HORÁRIO ==========
function abrirConfiguracaoHorario() {
    const modalHTML = '<div id="modalHorario" class="modal-overlay" onclick="if(event.target===this)fecharModalHorario()">' +
        '<div class="modal-content" style="max-width:900px;">' +
        '<div class="modal-header"><h3 style="color:#0047B6;margin:0;">🕐 Configurar Meu Horário</h3>' +
        '<button class="modal-close" onclick="fecharModalHorario()">✖</button></div>' +
        '<div id="gradeHorario" style="margin:20px 0;max-height:60vh;overflow-y:auto;"></div>' +
        '<div class="modal-footer">' +
        '<button onclick="salvarHorario()" class="btn-success">Salvar</button>' +
        '<button onclick="fecharModalHorario()" class="btn-cancel">Cancelar</button></div></div></div>';
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    renderGradeHorario();
}

function renderGradeHorario() {
    const container = document.getElementById('gradeHorario');
    if (!container) return;
    
    const dias = ['SEG', 'TER', 'QUA', 'QUI', 'SEX'];
    let html = '<div style="display:grid;grid-template-columns:80px repeat(5,1fr);gap:2px;">';
    html += '<div class="col-header">Horário</div>';
    
    dias.forEach(function(dia) {
        html += '<div class="col-header">' + dia + '</div>';
    });

    for (let i = 0; i < 7; i++) {
        html += '<div class="col-header">' + HORARIOS[i] + '</div>';
        
        for (let j = 0; j < 5; j++) {
            const dia = dias[j];
            // [FIX] Garante que a estrutura do horário existe antes de acessar
            const aulaData = (horarioProfessor[dia] && horarioProfessor[dia][i]) ? horarioProfessor[dia][i] : { disciplina: '', turma: '' };
            
            html += '<div style="padding:5px;border:1px solid #ddd;background:white;">' +
                '<select style="width:100%;margin-bottom:5px;" onchange="atualizarDisciplinaHorario(\'' + dia + '\',' + i + ',this.value)">' +
                '<option value="">-- Sem aula --</option>';
            
            DISCIPLINAS.forEach(function(d) {
                const selected = aulaData.disciplina === d.id ? 'selected' : '';
                html += '<option value="' + d.id + '" ' + selected + '>' + d.icone + ' ' + d.nome + '</option>';
            });
            
            html += '</select>';
            
            if (aulaData.disciplina) {
                html += '<select style="width:100%;" onchange="atualizarTurmaHorario(\'' + dia + '\',' + i + ',this.value)">' +
                    '<option value="">Selecione turma</option>';
                
                TURMAS.forEach(function(t) {
                    const selected = aulaData.turma === t ? 'selected' : '';
                    html += '<option value="' + t + '" ' + selected + '>Turma ' + t + '</option>';
                });
                
                html += '</select>';
            }
            html += '</div>';
        }
    }
    html += '</div>';
    container.innerHTML = html;
}

// [FIX] Inicializa o dia como objeto (não array) para evitar buracos em índices
function atualizarDisciplinaHorario(dia, aulaIndex, disciplina) {
    if (!horarioProfessor[dia]) horarioProfessor[dia] = {};
    if (!horarioProfessor[dia][aulaIndex]) horarioProfessor[dia][aulaIndex] = {};
    horarioProfessor[dia][aulaIndex].disciplina = disciplina;
    horarioProfessor[dia][aulaIndex].turma = '';
    renderGradeHorario();
}

function atualizarTurmaHorario(dia, aulaIndex, turma) {
    if (!horarioProfessor[dia]) horarioProfessor[dia] = {};
    if (!horarioProfessor[dia][aulaIndex]) horarioProfessor[dia][aulaIndex] = {};
    horarioProfessor[dia][aulaIndex].turma = turma;
}

function salvarHorario() {
    if (!usuarioLogado) return;
    lsSet('horarioProfessor_' + usuarioLogado.usuario, horarioProfessor);
    alert('Horário salvo com sucesso!');
    fecharModalHorario();
    atualizarStatusHorario();
    if (semanas.length > 0) {
        aplicarHorarioNasSemanas();
        renderSemanas();
    }
}

function aplicarHorarioNasSemanas() {
    semanas.forEach(function(semana, index) {
        const chave = 'semana_' + index;
        if (planejamentos[chave]) {
            const novaGrade = criarGradeBaseadaNoHorario();
            const gradeAntiga = planejamentos[chave].aulas;
            
            for (let dia = 0; dia < 5; dia++) {
                for (let aula = 0; aula < 7; aula++) {
                    if (gradeAntiga[dia] && gradeAntiga[dia][aula] && gradeAntiga[dia][aula].conteudo) {
                        novaGrade[dia][aula].conteudo = gradeAntiga[dia][aula].conteudo;
                    }
                }
            }
            planejamentos[chave].aulas = novaGrade;
        }
    });
    lsSet('planejamentos_' + usuarioLogado.usuario, planejamentos);
}

function fecharModalHorario() {
    const modal = document.getElementById('modalHorario');
    if (modal) modal.remove();
}

function atualizarStatusHorario() {
    const statusElement = document.getElementById('statusHorario');
    if (!statusElement) return;
    
    let totalAulas = 0;
    Object.keys(horarioProfessor).forEach(function(dia) {
        if (horarioProfessor[dia]) {
            Object.values(horarioProfessor[dia]).forEach(function(aula) {
                if (aula && aula.disciplina && aula.turma) totalAulas++;
            });
        }
    });

    if (totalAulas === 0) {
        statusElement.innerHTML = '⚠️ Configure seu horário primeiro';
        statusElement.style.color = '#d32f2f';
    } else {
        statusElement.innerHTML = '✅ Horário configurado: ' + totalAulas + ' aulas por semana';
        statusElement.style.color = '#2E7D32';
    }
}

// ========== PLANEJAMENTO ==========
function gerarSemanas(dataISO) {
    if (!dataISO) return;
    
    if (Object.keys(horarioProfessor).length === 0) {
        alert('Configure seu horário primeiro! Clique em "Meu Horário"');
        abrirConfiguracaoHorario();
        return;
    }

    semanas = [];
    // [FIX] Usa parseDateLocal para evitar bug de fuso horário com datas ISO
    const data = parseDateLocal(dataISO);
    const diaSemana = data.getDay();
    
    if (diaSemana !== 1) {
        const ajuste = diaSemana === 0 ? 1 : 1 - diaSemana;
        data.setDate(data.getDate() + ajuste);
    }

    for (let i = 0; i < 43; i++) {
        const inicio = new Date(data);
        const fim = new Date(data);
        fim.setDate(fim.getDate() + 4);
        semanas.push({ id: i + 1, inicio: new Date(inicio), fim: new Date(fim) });
        data.setDate(data.getDate() + 7);
    }

    if (usuarioLogado) {
        localStorage.setItem('dataInicioLetivo_' + usuarioLogado.usuario, dataISO);
    }
    inicializarPlanejamentos();
    renderSemanas();
}

function inicializarPlanejamentos() {
    semanas.forEach(function(semana, index) {
        const chave = 'semana_' + index;
        if (!planejamentos[chave]) {
            planejamentos[chave] = {
                aulas: criarGradeBaseadaNoHorario(),
                anotacoes: ''
            };
        }
    });
    if (usuarioLogado) {
        lsSet('planejamentos_' + usuarioLogado.usuario, planejamentos);
    }
}

function criarGradeBaseadaNoHorario() {
    const dias = ['SEG', 'TER', 'QUA', 'QUI', 'SEX'];
    const grade = [];
    
    for (let i = 0; i < 5; i++) {
        grade[i] = [];
        for (let j = 0; j < 7; j++) {
            grade[i][j] = { disciplina: null, turma: null, conteudo: '' };
        }
    }
    
    dias.forEach(function(dia, diaIndex) {
        if (horarioProfessor[dia]) {
            // [FIX] Usa Object.keys para iterar sobre objeto (não array com buracos)
            Object.keys(horarioProfessor[dia]).forEach(function(aulaIndexStr) {
                const aulaIndex = parseInt(aulaIndexStr);
                const aulaData = horarioProfessor[dia][aulaIndex];
                if (aulaData && aulaData.disciplina && aulaData.turma) {
                    grade[diaIndex][aulaIndex] = {
                        disciplina: aulaData.disciplina,
                        turma: aulaData.turma,
                        conteudo: ''
                    };
                }
            });
        }
    });
    return grade;
}

function renderSemanas() {
    const container = document.getElementById('listaSemanas');
    if (!container) return;
    container.innerHTML = '';

    semanas.forEach(function(semana, index) {
        const div = document.createElement('div');
        div.className = 'semana-item';
        div.onclick = function() { abrirSemana(index); };
        
        div.innerHTML = '<h3 style="margin:0 0 5px 0;color:#0047B6;">Semana ' + semana.id + '</h3>' +
            '<p style="margin:0;color:#666;font-size:14px;">' + semana.inicio.toLocaleDateString('pt-BR') + ' a ' + semana.fim.toLocaleDateString('pt-BR') + '</p>';
        
        container.appendChild(div);
    });

    const contador = document.getElementById('contadorSemanas');
    if (contador) contador.textContent = semanas.length + ' semanas geradas';
}

function abrirSemana(index) {
    semanaAtual = index;
    const semana = semanas[index];
    document.getElementById('paginaSemanas').classList.add('hidden');
    document.getElementById('paginaAulas').classList.remove('hidden');

    const titulo = document.getElementById('tituloSemana');
    if (titulo) {
        titulo.textContent = 'Semana ' + semana.id + ' - ' + semana.inicio.toLocaleDateString('pt-BR') + ' a ' + semana.fim.toLocaleDateString('pt-BR');
    }
    renderGradeSemana(index);
}

function renderGradeSemana(index) {
    const container = document.getElementById('gradeSemana');
    if (!container) return;
    
    const semana = semanas[index];
    const chave = 'semana_' + index;
    const planejamentoSemana = planejamentos[chave] || { aulas: criarGradeBaseadaNoHorario(), anotacoes: '' };

    let html = '<div style="display:grid;grid-template-columns:100px repeat(5,1fr);gap:1px;background:#f0f0f0;border:1px solid #f0f0f0;">';
    html += '<div class="col-header">Horário</div>';

    DIAS_SEMANA_COMPLETO.forEach(function(diaCompleto, i) {
        const data = new Date(semana.inicio);
        data.setDate(data.getDate() + i);
        html += '<div class="col-header">' + diaCompleto + '<br><small>' + data.toLocaleDateString('pt-BR') + '</small></div>';
    });

    for (let aula = 0; aula < 7; aula++) {
        html += '<div class="col-header">' + HORARIOS[aula] + '<br><small>45 min</small></div>';
        
        for (let dia = 0; dia < 5; dia++) {
            const aulaData = (planejamentoSemana.aulas[dia] && planejamentoSemana.aulas[dia][aula])
                ? planejamentoSemana.aulas[dia][aula]
                : { disciplina: null, turma: null, conteudo: '' };
            const temAula = aulaData.disciplina && aulaData.turma;
            
            html += '<div class="cell">';
            
            if (temAula) {
                // [FIX] Usa getNomeDisciplina() com find() em vez de forEach + reatribuição de let
                const nomeDisc = getNomeDisciplina(aulaData.disciplina);
                
                html += '<div class="cell-info"><strong style="font-size:13px;">' + nomeDisc + '</strong>' +
                    '<div style="font-size:11px;color:#666;">🏫 Turma ' + aulaData.turma + '</div></div>' +
                    '<textarea id="conteudo-' + dia + '-' + aula + '" style="width:100%;height:60px;padding:5px;border:1px solid #ddd;border-radius:4px;font-size:11px;" ' +
                    'placeholder="Conteúdo da aula..." oninput="salvarConteudoAula(' + index + ',' + dia + ',' + aula + ',this.value)">' + 
                    (aulaData.conteudo || '') + '</textarea>' +
                    '<div class="cell-actions">' +
                    '<button class="btn-ia" onclick="abrirModalIA(' + index + ',' + dia + ',' + aula + ')">🤖 Gerar Plano</button>' +
                    '<button class="btn-apagar" onclick="apagarConteudoAula(' + index + ',' + dia + ',' + aula + ')">🗑️</button></div>';
            } else {
                html += '<div style="color:#999;font-style:italic;text-align:center;padding:20px 0;">Sem aula</div>';
            }
            html += '</div>';
        }
    }
    html += '</div>';

    // [FIX] A grade vai apenas para #gradeSemana; as anotações ficam em
    // #anotacoesSemanaContainer separado, evitando sobreposição visual.
    container.innerHTML = html;

    // Renderiza as anotações no container dedicado (definido no index.html)
    const anotacoesContainer = document.getElementById('anotacoesSemanaContainer');
    if (anotacoesContainer) {
        anotacoesContainer.innerHTML =
            '<div style="margin-top:20px;background:white;padding:25px;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,0.05);">' +
            '<h3 style="margin:0 0 12px;color:#0047B6;">📝 Anotações da Semana</h3>' +
            '<textarea id="anotacoesSemana" style="width:100%;height:80px;padding:10px;border:1px solid #ddd;border-radius:6px;font-family:inherit;font-size:14px;resize:vertical;" ' +
            'placeholder="Anotações gerais..." oninput="salvarAnotacoesSemana(' + index + ',this.value)">' +
            (planejamentoSemana.anotacoes || '') + '</textarea>' +
            '<div style="margin-top:10px;display:flex;gap:10px;">' +
            '<button onclick="apagarAnotacoesSemana(' + index + ')" class="btn-danger">🗑️ Apagar Anotações</button>' +
            '</div></div>';
    }
}

// ========== IA GEMINI ==========
function abrirModalIA(semanaIndex, diaIndex, aulaIndex) {
    const chave = 'semana_' + semanaIndex;
    const aulaData = planejamentos[chave].aulas[diaIndex][aulaIndex];
    
    if (!aulaData.disciplina || !aulaData.turma) {
        alert('⚠️ Esta aula não possui disciplina ou turma configurada.');
        return;
    }
    
    dadosContextoIA = { semana: semanaIndex, dia: diaIndex, aula: aulaIndex };
    
    // [FIX] Usa getNomeDisciplina() com find() em vez de forEach + reatribuição de let
    const nomeDisciplina = getNomeDisciplina(aulaData.disciplina);
    
    document.getElementById('modalDisciplina').textContent = nomeDisciplina;
    document.getElementById('modalTurma').textContent = aulaData.turma;
    document.getElementById('modalTitulo').value = '';
    document.getElementById('modalHabilidade').value = '';
    
    document.getElementById('modalIA').classList.remove('hidden');
}

function fecharModalIA() {
    document.getElementById('modalIA').classList.add('hidden');
}

async function gerarPlanoComIAModal() {
    const titulo = document.getElementById('modalTitulo').value.trim();
    const habilidade = document.getElementById('modalHabilidade').value.trim();
    const apiKey = document.getElementById('geminiApiKey').value.trim();
    
    if (!apiKey) {
        alert('⚠️ Por favor, insira sua API Key do Gemini no topo da página.');
        return;
    }
    if (!titulo) {
        alert('⚠️ Por favor, preencha o título da aula.');
        return;
    }
    
    const btn = document.getElementById('btnGerarIA');
    btn.disabled = true;
    btn.innerHTML = '⏳ Gerando...';
    
    const semana = dadosContextoIA.semana;
    const dia = dadosContextoIA.dia;
    const aula = dadosContextoIA.aula;
    
    // [FIX] Usa getNomeDisciplina() com find() em vez de forEach + reatribuição de let
    const disciplinaNome = getNomeDisciplina(planejamentos['semana_' + semana].aulas[dia][aula].disciplina);
    const turma = document.getElementById('modalTurma').textContent;
    
    const prompt = 'Atue como especialista em planejamento pedagógico SESI. Crie plano de aula seguindo ESTRITAMENTE:\n\n' +
        'DADOS:\n- Disciplina: ' + disciplinaNome + '\n- Turma: ' + turma + '\n- Título: ' + titulo + '\n- Habilidade: ' + (habilidade || 'Não especificada') + '\n\n' +
        'ESTRUTURA OBRIGATÓRIA:\n\n' +
        '**Título da aula**\n' + titulo + '\n\n' +
        '**Objetivos da aula**\n(Liste 2-3 objetivos claros)\n\n' +
        '**Objeto de Conhecimento**\n(Conceitos principais da BNCC)\n\n' +
        '**Momentos (Desenvolvimento)**\n1. **Abertura:** (Situação-problema - 10 min)\n2. **Exploração:** (Explicação - 15 min)\n3. **Prática:** (Atividade - 15 min)\n4. **Consolidação:** (Fechamento - 5 min)\n\n' +
        '**Estratégias**\n(Metodologias ativas e recursos)\n\n' +
        '**Tarefa de casa**\n(Atividade sugerida)\n\nRetorne APENAS o plano formatado.';

    // Cadeia de fallback: tenta modelos do mais leve para o mais pesado.
    // Se a cota de um esgotar, tenta o próximo automaticamente.
    const MODELOS_GEMINI = [
        'gemini-2.0-flash-lite',
        'gemini-2.0-flash',
        'gemini-1.5-flash'
    ];

    try {
        let textoGerado = null;
        let ultimoErro = null;

        for (let m = 0; m < MODELOS_GEMINI.length; m++) {
            const modelo = MODELOS_GEMINI[m];
            const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + modelo + ':generateContent?key=' + apiKey;

            try {
                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
                    })
                });

                const data = await response.json();

                // Cota esgotada ou modelo indisponível → tenta o próximo
                if (data.error) {
                    const cod = data.error.code || 0;
                    const msg = data.error.message || '';
                    if (cod === 429 || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED')) {
                        ultimoErro = 'Cota esgotada no modelo ' + modelo;
                        continue; // tenta o próximo modelo
                    }
                    throw new Error(msg); // erro não relacionado à cota → propaga
                }

                textoGerado = data.candidates[0].content.parts[0].text;
                break; // sucesso — sai do loop

            } catch (fetchErr) {
                // Erro de rede no modelo atual → tenta o próximo
                ultimoErro = fetchErr.message;
                continue;
            }
        }

        if (!textoGerado) {
            throw new Error('Todos os modelos Gemini estão com cota esgotada.\n\nAcesse https://ai.dev/rate-limit para verificar seu uso, ou aguarde alguns minutos antes de tentar novamente.\n\n(' + ultimoErro + ')');
        }
        
        const chave = 'semana_' + semana;
        planejamentos[chave].aulas[dia][aula].conteudo = textoGerado;
        lsSet('planejamentos_' + usuarioLogado.usuario, planejamentos);
        
        fecharModalIA();
        renderGradeSemana(semana);
        alert('✅ Plano gerado com sucesso!');
        
    } catch (error) {
        console.error(error);
        const msg = error.message || '';
        if (msg.includes('quota') || msg.includes('cota') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
            alert('⚠️ Cota da API Gemini esgotada.\n\nSoluções:\n• Aguarde alguns minutos e tente novamente\n• Verifique seu plano em: https://ai.dev/rate-limit\n• Considere fazer upgrade para o plano pago');
        } else if (msg.includes('API_KEY') || msg.includes('403')) {
            alert('🔑 Chave API inválida ou sem permissão.\n\nVerifique se colou a chave corretamente no campo API KEY.');
        } else {
            alert('❌ Erro ao gerar plano: ' + msg);
        }
    } finally {
        btn.disabled = false;
        btn.innerHTML = '✨ Gerar Planejamento';
    }
}

// ========== SALVAMENTO ==========
function salvarConteudoAula(semanaIndex, diaIndex, aulaIndex, conteudo) {
    if (!usuarioLogado) return;
    const chave = 'semana_' + semanaIndex;
    if (!planejamentos[chave]) {
        planejamentos[chave] = { aulas: criarGradeBaseadaNoHorario(), anotacoes: '' };
    }
    planejamentos[chave].aulas[diaIndex][aulaIndex].conteudo = conteudo;
    lsSet('planejamentos_' + usuarioLogado.usuario, planejamentos);
}

function apagarConteudoAula(semanaIndex, diaIndex, aulaIndex) {
    if (confirm('Tem certeza que deseja apagar o conteúdo desta aula?')) {
        const chave = 'semana_' + semanaIndex;
        if (planejamentos[chave]) {
            planejamentos[chave].aulas[diaIndex][aulaIndex].conteudo = '';
            if (usuarioLogado) {
                lsSet('planejamentos_' + usuarioLogado.usuario, planejamentos);
            }
            renderGradeSemana(semanaIndex);
            alert('Conteúdo apagado com sucesso!');
        }
    }
}

function apagarTodaSemana() {
    if (semanaAtual === -1) { alert('Nenhuma semana selecionada!'); return; }
    if (confirm('⚠️ ATENÇÃO: Isso apagará TODOS os conteúdos desta semana. Continuar?')) {
        const chave = 'semana_' + semanaAtual;
        if (planejamentos[chave]) {
            for (let dia = 0; dia < 5; dia++) {
                for (let aula = 0; aula < 7; aula++) {
                    planejamentos[chave].aulas[dia][aula].conteudo = '';
                }
            }
            planejamentos[chave].anotacoes = '';
            if (usuarioLogado) {
                lsSet('planejamentos_' + usuarioLogado.usuario, planejamentos);
            }
            renderGradeSemana(semanaAtual);
            alert('Semana apagada!');
        }
    }
}

function salvarAnotacoesSemana(semanaIndex, anotacoes) {
    if (!usuarioLogado) return;
    const chave = 'semana_' + semanaIndex;
    if (!planejamentos[chave]) {
        planejamentos[chave] = { aulas: criarGradeBaseadaNoHorario(), anotacoes: '' };
    }
    planejamentos[chave].anotacoes = anotacoes;
    lsSet('planejamentos_' + usuarioLogado.usuario, planejamentos);
}

function apagarAnotacoesSemana(semanaIndex) {
    if (confirm('Tem certeza que deseja apagar todas as anotações desta semana?')) {
        const chave = 'semana_' + semanaIndex;
        if (planejamentos[chave]) {
            planejamentos[chave].anotacoes = '';
            if (usuarioLogado) {
                lsSet('planejamentos_' + usuarioLogado.usuario, planejamentos);
            }
            renderGradeSemana(semanaIndex);
            alert('Anotações apagadas com sucesso!');
        }
    }
}

// [FIX] copiarConteudo com fallback para contextos sem HTTPS (file://)
function copiarConteudo(semanaIndex, diaIndex, aulaIndex) {
    const chave = 'semana_' + semanaIndex;
    const aula = planejamentos[chave] && planejamentos[chave].aulas[diaIndex] && planejamentos[chave].aulas[diaIndex][aulaIndex];
    if (!aula || !aula.conteudo) { alert('Nada para copiar!'); return; }
    
    const nomeDisc = getNomeDisciplina(aula.disciplina);
    const texto = 'Conteúdo da aula (' + nomeDisc + ' - Turma ' + aula.turma + '):\n\n' + aula.conteudo;
    
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(texto).then(function() {
            alert('Conteúdo copiado para a área de transferência!');
        }).catch(function() {
            copiarFallback(texto);
        });
    } else {
        copiarFallback(texto);
    }
}

function copiarFallback(texto) {
    const textarea = document.createElement('textarea');
    textarea.value = texto;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
        document.execCommand('copy');
        alert('Conteúdo copiado para a área de transferência!');
    } catch (e) {
        alert('Não foi possível copiar automaticamente. Selecione e copie manualmente.');
    }
    document.body.removeChild(textarea);
}

// ========== EXPORTAÇÃO ==========
function formatarConteudoCompletoDOC(conteudo) {
    if (!conteudo || conteudo.trim() === '') return 'Sem conteúdo planejado';
    return conteudo.replace(/\n/g, '<br>').replace(/  /g, ' &nbsp;');
}

function exportarSemanaDOC() {
    if (semanaAtual === -1) { alert('Nenhuma semana selecionada!'); return; }
    
    const semana = semanas[semanaAtual];
    const chave = 'semana_' + semanaAtual;
    const planejamento = planejamentos[chave] || { aulas: [], anotacoes: '' };

    let html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Planejamento Semanal - Semana ' + semana.id + '</title>' +
        '<style>@page{size:landscape;margin:2cm 1cm 1cm 1cm}body{font-family:Calibri,Arial,sans-serif;margin:0;padding:0;font-size:10.5pt}' +
        '.tabela-planejamento{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9.5pt}' +
        '.tabela-planejamento thead th{background-color:#0047B6;color:#FFFFFF;padding:8px 4px;text-align:center}' +
        '.coluna-horario{width:10%!important;background-color:#e6f0ff!important;color:#0047B6!important}' +
        '.tabela-planejamento tbody td{padding:6px 4px;border:1px solid #cccccc;height:85px}</style></head><body>' +
        '<div style="text-align:center;margin-bottom:20px;"><h1 style="color:#0047B6;">📚 PLANEJAMENTO SEMANAL DE AULAS</h1>' +
        '<h3>Semana ' + semana.id + ' • ' + formatarDataDOC(semana.inicio) + ' a ' + formatarDataDOC(semana.fim) + '</h3>' +
        '<p><strong>Professor:</strong> ' + (usuarioLogado ? usuarioLogado.nome : 'Não informado') + '</p></div>' +
        '<table class="tabela-planejamento"><thead><tr><th class="coluna-horario">HORÁRIO</th>';

    for (let dia = 0; dia < 5; dia++) {
        const dataDia = new Date(semana.inicio);
        dataDia.setDate(dataDia.getDate() + dia);
        html += '<th>' + DIAS_SEMANA_COMPLETO[dia] + '<br>' + formatarDataDOC(dataDia) + '</th>';
    }
    html += '</tr></thead><tbody>';

    for (let aula = 0; aula < 7; aula++) {
        html += '<tr><td class="coluna-horario">' + HORARIOS[aula] + '<br><small>45 min</small></td>';
        
        for (let dia = 0; dia < 5; dia++) {
            const aulaData = planejamento.aulas[dia] && planejamento.aulas[dia][aula] ? planejamento.aulas[dia][aula] : { disciplina: null, turma: null, conteudo: '' };
            
            if (aulaData.disciplina && aulaData.turma) {
                // [FIX] Usa getNomeDisciplina() com find()
                const nomeDisc = getNomeDisciplina(aulaData.disciplina);
                const conteudoFormatado = formatarConteudoCompletoDOC(aulaData.conteudo || '');
                
                html += '<td><div><strong>' + nomeDisc + '</strong></div><div><small>Turma ' + aulaData.turma + '</small></div>' +
                    '<div style="margin-top:5px;font-size:9pt;">' + conteudoFormatado + '</div></td>';
            } else {
                html += '<td style="color:#999;font-style:italic;">Sem aula</td>';
            }
        }
        html += '</tr>';
    }
    html += '</tbody></table>';

    if (planejamento.anotacoes && planejamento.anotacoes.trim() !== '') {
        html += '<div style="margin-top:30px;padding:15px;border:2px solid #F2B817;background:#fff8e1;">' +
            '<h3 style="color:#d48806;">📝 ANOTAÇÕES DA SEMANA</h3><p>' + planejamento.anotacoes.replace(/\n/g, '<br>') + '</p></div>';
    }

    html += '<div style="margin-top:30px;text-align:center;font-size:9pt;color:#666;border-top:1px solid #ddd;padding-top:10px;">' +
        '<p>Documento gerado pelo Sistema Planejador de Aulas • ' + new Date().toLocaleDateString('pt-BR') + '</p></div></body></html>';

    const blob = new Blob([html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'planejamento_semana_' + semana.id + '_' + formatarDataDOC(semana.inicio).replace(/\//g, '-') + '.doc';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    alert('Documento Word exportado com sucesso!');
}

function exportarParaDOC() {
    if (semanas.length === 0) {
        alert('Nenhuma semana gerada! Configure o horário e a data de início primeiro.');
        return;
    }
    
    const opcao = prompt('Escolha o tipo de exportação:\n1 - Semana atual (DOC/Word)\n2 - Semana específica (DOC/Word)\n\nDigite o número:');

    if (opcao === '1') {
        if (semanaAtual !== -1) {
            exportarSemanaDOC();
        } else {
            alert('Nenhuma semana selecionada!');
        }
    } else if (opcao === '2') {
        const semanaNum = prompt('Digite o número da semana (1 a ' + semanas.length + '):');
        const num = parseInt(semanaNum);
        if (num >= 1 && num <= semanas.length) {
            const index = num - 1;
            const temp = semanaAtual;
            semanaAtual = index;
            exportarSemanaDOC();
            semanaAtual = temp;
        } else {
            alert('Número de semana inválido!');
        }
    } else {
        alert('Opção inválida!');
    }
}

// ========== INICIALIZAÇÃO GLOBAL ==========
document.addEventListener('DOMContentLoaded', function() {
    const usuarioSalvo = lsGet('usuarioLogado');
    if (usuarioSalvo) {
        usuarioLogado = usuarioSalvo;
        iniciarAplicacao();
    }
    
    const usuarioLembrado = localStorage.getItem('usuarioLembrado');
    if (usuarioLembrado && document.getElementById('loginUsuario')) {
        document.getElementById('loginUsuario').value = usuarioLembrado;
        document.getElementById('lembrarUsuario').checked = true;
    }
    mostrarLogin();
});

console.log('✅ Sistema Planejador de Aulas carregado!');