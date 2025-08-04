// Contadores de tentativas
let maxAttempts = {
    'ATI': 3, // Tentativas permitidas para o domínio ATI
    'MDU': 3  // Tentativas permitidas para o domínio MDU
};

let attemptCounter = {
    'ATI': 0,
    'MDU': 0
};

// Função para carregar credenciais salvas do localStorage
function loadCredentials() {

    const rememberMe = localStorage.getItem('rememberMe') === 'true';
    if (rememberMe) {
        document.getElementById('cpf').value = localStorage.getItem('cpf') || '';
        document.getElementById('usuario').value = localStorage.getItem('usuario') || '';
        document.getElementById('senha').value = localStorage.getItem('senha') || '';
        document.getElementById('remember-me').checked = true;
    } else {
        document.getElementById('cpf').value = '';
        document.getElementById('usuario').value = '';
        document.getElementById('senha').value = '';
        document.getElementById('remember-me').checked = false;
    }
}

// Carregar credenciais quando a página é carregada
document.addEventListener('DOMContentLoaded', loadCredentials);

// Função para salvar os dados de domínio, CPF, usuário e senha
function saveCredentials() {
    var cpf = $('#cpf').val();
    var usuario = $('#usuario').val();
    var senha = $('#senha').val();
    var rememberMe = $('#remember-me').is(':checked');
    
    if (rememberMe) {
        localStorage.setItem('cpf', cpf);
        localStorage.setItem('usuario', usuario);
        localStorage.setItem('senha', senha);
        localStorage.setItem('rememberMe', 'true');
    } else {
        localStorage.removeItem('cpf');
        localStorage.removeItem('usuario');
        localStorage.removeItem('senha');
        localStorage.removeItem('rememberMe');
    }
}

// Atualiza os dados salvos quando o checkbox é marcado ou desmarcado
$('#remember-me').change(function () {
saveCredentials();
});

// Atualiza os dados salvos quando houver alterações nos campos
$('#cpf, #usuario, #senha').on('input', function () {
saveCredentials();
});

// Função para validar o CPF
function validateCPF(cpf) {
    cpf = cpf.replace(/\D/g, ''); // Remove qualquer caractere não numérico
    if (cpf.length !== 11) {
        showPopupAviso('CPF deve conter 11 dígitos'); // Exibe o aviso com a mensagem
        return false;
    }
    return true;
}

// Função para exibir o popup de aviso com uma mensagem personalizada
function showPopupAviso(mensagem) {
    var popup = document.getElementById('popup_erro');
    document.querySelector('#popup_erro p').innerText = mensagem; // Atualiza o texto da mensagem
    popup.style.display = 'flex'; // Exibe o popup
    }

// Função para fechar o popup
document.getElementById('popupCloseErro').onclick = function () {
    document.getElementById('popup_erro').style.display = 'none';
    };

// Função para permitir apenas números no campo CPF
function restrictInputToNumbers(event) {
    const input = event.target;
    const value = input.value;
    // Permite apenas números
    input.value = value.replace(/\D/g, '');
    }

// Adiciona o listener para restringir a entrada do CPF
document.getElementById('cpf').addEventListener('input', restrictInputToNumbers);

// Função para exibir a tela de carregamento
function showLoading() {
    document.getElementById('loading').style.display = 'flex';
    }

// Função para ocultar a tela de carregamento
function hideLoading() {
    document.getElementById('loading').style.display = 'none';
    }

// Função para exibir o popup de erro
function showErrorPopup(message) {
    document.getElementById('error-message').textContent = message;
    document.getElementById('error-popup').style.display = 'block';
    }

// Função para fechar o popup de erro
function closeErrorPopup() {
    document.getElementById('error-popup').style.display = 'none';
    }

// Função para fazer a tentativa de login
function attemptLogin(dominio, formData) {
    if (attemptCounter[dominio] >= maxAttempts[dominio]) {
        showErrorPopup(`Máximo de tentativas para ${dominio} atingido. Consulte o Usuário Master`);
        hideLoading();
        return; // Bloqueia mais tentativas
    }

    const dominiosemformato = $('#dom').val();
    localStorage.setItem('dominiosemformato', dominiosemformato);
    localStorage.setItem('dominioselecionado', dominio);
    localStorage.setItem("cpf", $('#cpf').val());
    localStorage.setItem("usuario", $('#usuario').val());
    localStorage.setItem("senha", $('#senha').val());

    return $.ajax({
        url: '/login',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(formData),
    }).done(function (data) {
        // Login bem-sucedido
        attemptCounter[dominio] = 0; // Reseta o contador em caso de sucesso
        localStorage.setItem(`token_${dominio.toLowerCase()}`, data.token);
        localStorage.setItem(`chave_${dominio.toLowerCase()}`, data.chave);
        localStorage.setItem(`tokenjwt`, data.tokenjwt);

        
    }).fail(function () {
        attemptCounter[dominio]++; // Incrementa o contador de tentativas em caso de falha
        let attemptsLeft = maxAttempts[dominio] - attemptCounter[dominio];
        showErrorPopup(`Falha no login no domínio ${dominio}.\nVocê tem ${attemptsLeft} tentativa(s) restante(s).`);
    });
}

// Função para lidar com o login em múltiplos domínios
function attemptMultipleLogins(formData) {
    const promises = [];

    // Função para atrasar a execução
    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Realiza a tentativa de login com atraso entre os domínios
    const loginWithDelay = async () => {
        for (const dominio of ['ATI', 'MDU']) {
            const formDataCopy = { ...formData, dominio: dominio }; // Copia e ajusta o domínio
            promises.push(attemptLogin(dominio, formDataCopy));

            // Atraso de 1 segundo entre as requisições
            await delay(1000);
        }

        // Aguarda todas as requisições
        return Promise.allSettled(promises).then(results => {
            let allSuccessful = true;
            let errorMessages = [];

            results.forEach((result, index) => {
                const dominio = ['ATI', 'MDU'][index];
                if (result.status === 'fulfilled') {
                    const data = result.value;
                    attemptCounter[dominio] = 0; // Reseta o contador em caso de sucesso
                } else {
                    allSuccessful = false;
                    let attemptsLeft = maxAttempts[dominio] - attemptCounter[dominio]; // Calcula tentativas restantes
                    errorMessages.push(`Falha no login no domínio ${dominio}. Você tem ${attemptsLeft} tentativa(s) restante(s).`);
                    hideLoading();
                }
            });

            if (errorMessages.length > 0) {
                const errorMessageElement = document.getElementById('error-message');
                errorMessageElement.innerHTML = errorMessages.join(' '); // Use innerHTML para permitir que <br> seja interpretado
                showErrorPopup(errorMessageElement.innerHTML); // Passe a mensagem formatada para o popup
            }

            if (allSuccessful) {
                // Redireciona se ambos os logins foram bem-sucedidos
                // Define a URL base do destino
                const destino = "https://b4101540b4f4.ngrok-free.app/conferencia_ctrc.html";

                // Redireciona após login
                window.location.href = destino;

            }
        });
    };

    // Inicia o processo com atraso entre as requisições
    loginWithDelay();
}

// Manipulador de envio do formulário
document.getElementById('login-form').addEventListener('submit', function (event) {
    event.preventDefault();
    showLoading();
    $('#login-status').hide();

    // Valida o CPF
    var cpf = $('#cpf').val();
    if (!validateCPF(cpf)) {
        hideLoading();
        return;
    }

    // Dados do formulário
    const dominioSelecionado = $('#dom').val();
    const formData = {
        cpf: cpf,
        usuario: $('#usuario').val(),
        senha: $('#senha').val()
    };

    // Verifica se é necessário fazer login em múltiplos domínios
    if (dominioSelecionado === 'ATI & MDU') {
        attemptMultipleLogins(formData).always(hideLoading); // Oculta o loading após todas as tentativas
    } else {
        formData.dominio = dominioSelecionado;

        // Tenta fazer login no domínio selecionado
        attemptLogin(dominioSelecionado, formData).done(function (data) {
            // Se a tentativa de login for bem-sucedida, armazena os dados
            localStorage.setItem(`token_${dominioSelecionado.toLowerCase()}`, data.token);
            localStorage.setItem(`chave_${dominioSelecionado.toLowerCase()}`, data.chave);
            localStorage.setItem(`tokenjwt`, data.tokenjwt);
            window.location.href = 'conferencia_ctrc.html'; // Redireciona para troca-de-gelo
        }).fail(function () {
            // Aqui, a falha de login é tratada (caso você queira adicionar lógica específica)
            // As mensagens de erro já são exibidas na função attemptLogin, então essa parte pode ser opcional
            // Você pode adicionar um popup ou mensagem personalizada se desejar
        }).always(hideLoading); // Oculta a tela de carregamento independentemente do resultado
    }
});


const togglePassword = document.querySelector('#toggle-password');
const passwordField = document.querySelector('#senha');

togglePassword.addEventListener('click', function () {
// Alternar o tipo de input entre 'password' e 'text'
const type = passwordField.getAttribute('type') === 'password' ? 'text' : 'password';
passwordField.setAttribute('type', type);

// Alternar o ícone do olho (pode adicionar diferentes imagens baseadas no estado)
if (type === 'password') {
togglePassword.src = 'data:image/png;base64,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'; // ícone "fechado"
} else {
togglePassword.src = 'data:image/png;base64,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'; // ícone "aberto"
}
});

function alterar_url(nova){
    history.pushState({}, null, nova);
  }

function openHelp() {
    var modal = document.getElementById("helpModal");
    modal.style.display = "block"; // Exibe o modal
}

function closeHelp() {
    var modal = document.getElementById("helpModal");
    modal.style.display = "none"; // Esconde o modal
}

// Fecha o modal se o usuário clicar fora dele
window.onclick = function(event) {
    var modal = document.getElementById("helpModal");
    if (event.target == modal) {
        modal.style.display = "none";
    }
}
