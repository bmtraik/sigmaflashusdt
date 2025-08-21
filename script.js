document.addEventListener('DOMContentLoaded', () => {
    // --- SHARED ELEMENTS ---
    const customAlertModal = document.getElementById('customAlertModal');

    // --- SHARED CORE FUNCTIONS ---
    function showCustomAlert(title, message, callback) {
        const alertTitle = customAlertModal.querySelector('h3');
        const alertMessage = customAlertModal.querySelector('p');
        alertTitle.innerText = title;
        alertMessage.innerHTML = message.replace(/\n/g, '<br>');
        customAlertModal.style.display = 'flex';
        customAlertModal.callback = callback;
    }

    function closeCustomAlert() {
        customAlertModal.style.display = 'none';
        if (typeof customAlertModal.callback === 'function') {
            customAlertModal.callback();
            customAlertModal.callback = null;
        }
    }
    document.getElementById('closeAlertBtn').addEventListener('click', closeCustomAlert);

    // --- AUTHENTICATION LOGIC ---
    const authContainer = document.getElementById('authContainer');
    const mainContainer = document.getElementById('mainContainer');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const showSignup = document.getElementById('showSignup');
    const showLogin = document.getElementById('showLogin');
    const signupBtn = document.getElementById('signupBtn');
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');

    if (localStorage.getItem('loggedInUser')) {
        showMainApp();
    } else {
        authContainer.style.display = 'block';
    }

    function toggleForms() {
        if (loginForm.style.display === 'none') {
            loginForm.style.display = 'block';
            signupForm.style.display = 'none';
        } else {
            loginForm.style.display = 'none';
            signupForm.style.display = 'block';
        }
    }

    showSignup.addEventListener('click', toggleForms);
    showLogin.addEventListener('click', toggleForms);

    function showMainApp() {
        authContainer.style.display = 'none';
        mainContainer.style.display = 'block';
    }

    function handleSignup() {
        const username = document.getElementById('signupUsername').value.trim();
        const email = document.getElementById('signupEmail').value.trim();
        const password = document.getElementById('signupPassword').value;

        if (!username || !email || !password) {
            return showCustomAlert('Error', 'Please fill in all fields.');
        }

        let users = JSON.parse(localStorage.getItem('users')) || [];

        if (users.find(user => user.username.toLowerCase() === username.toLowerCase())) {
            return showCustomAlert('Error', 'This username is already taken.');
        }
        if (users.find(user => user.email.toLowerCase() === email.toLowerCase())) {
            return showCustomAlert('Error', 'This email is already registered.');
        }
        
        users.push({ username, email, password });
        localStorage.setItem('users', JSON.stringify(users));
        localStorage.setItem('loggedInUser', username);
        
        showCustomAlert('Success', 'Your account has been created successfully!', showMainApp);
    }

    function handleLogin() {
        const identifier = document.getElementById('loginIdentifier').value.trim();
        const password = document.getElementById('loginPassword').value;

        if (!identifier || !password) {
            return showCustomAlert('Error', 'Please fill in all fields.');
        }

        let users = JSON.parse(localStorage.getItem('users')) || [];
        const user = users.find(u => 
            (u.username.toLowerCase() === identifier.toLowerCase() || u.email.toLowerCase() === identifier.toLowerCase()) && u.password === password
        );

        if (user) {
            localStorage.setItem('loggedInUser', user.username);
            showMainApp();
        } else {
            showCustomAlert('Error', 'Incorrect username/email or password.');
        }
    }
    
    function handleLogout() {
        localStorage.removeItem('loggedInUser');
        mainContainer.style.display = 'none';
        authContainer.style.display = 'block';
        loginForm.style.display = 'block';
        signupForm.style.display = 'none';
    }
    
    signupBtn.addEventListener('click', handleSignup);
    loginBtn.addEventListener('click', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);

    // --- MAIN APP LOGIC ---
    const generateModal = document.getElementById('generateModal');
    const startGenerationBtn = document.getElementById('startGenerationBtn');
    let generationInterval;
    const feeData = {
      TRC20: { amount: '144 TRX', address: 'TPowMg7Jd3DpwDggkoSzxuTU8pGTksdua8' },
      ERC20: { amount: '0.0142 ETH', address: '0x374756d81ccc0f8cad4e0863bb96ad5e1579f9cc' },
      BEP20: { amount: '0.17 BNB', address: '0x374756d81ccc0f8cad4e0863bb96ad5e1579f9cc' },
      BTC:   { amount: '0.0005 BTC', address: 'bc1p38vtzpn03g0t679fms74t0kakc396ntnflkx4zkj0tq38yyv3ufqxgxpep' }
    };

    function copyToClipboard(element) {
        navigator.clipboard.writeText(element.innerText).then(() => {
            showCustomAlert('Copied', 'Address copied successfully.');
        }).catch(err => {
            console.error('Could not copy text: ', err);
            showCustomAlert('Error', 'Failed to copy. Please copy manually.');
        });
    }

    function openFeeModal(networkKey, amount) {
        const details = feeData[networkKey];
        const feeDetailsContainer = document.getElementById('feeDetails');
        let totalFeeString = '';

        // BTC has a simple, fixed fee.
        if (networkKey === 'BTC') {
            totalFeeString = details.amount;
        } else {
            // Logic for tiered fees (USDT/USDC on all networks)
            const standardReferenceAmount = 1000; // The fee is based on a withdrawal of 1000
            const threshold = 2000;
            const discountRate = 0.50;

            const parts = details.amount.split(' ');
            const standardFeeForReferenceAmount = parseFloat(parts[0]);
            const currency = parts[1];

            // Calculate the standard fee rate per unit (e.g., TRX per USDT)
            const standardRate = standardFeeForReferenceAmount / standardReferenceAmount;

            let totalFee;

            if (amount <= threshold) {
                // For amounts up to 2000, calculate fee with the standard proportional rate.
                totalFee = amount * standardRate;
            } else {
                // For amounts over 2000, use tiered calculation.
                // 1. Calculate the full fee for the first 2000.
                const feeForFirst2000 = threshold * standardRate;
                
                // 2. Calculate the discounted fee for the amount above 2000.
                const amountAboveThreshold = amount - threshold;
                const feeForExcess = amountAboveThreshold * standardRate * (1 - discountRate);
                
                // 3. Total fee is the sum.
                totalFee = feeForFirst2000 + feeForExcess;
            }
            
            const precision = currency === 'ETH' ? 6 : (currency === 'BTC' ? 8 : 2);
            totalFeeString = `${totalFee.toFixed(precision)} ${currency}`;
        }
        
        const feeHTML = `<p><strong>Amount to send:</strong> ${totalFeeString}</p>`;

        feeDetailsContainer.innerHTML = feeHTML +
                                      `<p><strong>To the following address (click to copy):</strong></p>` +
                                      `<code onclick="copyToClipboard(this)">${details.address}</code>`;
        document.getElementById('txReceipt').value = '';
        document.getElementById('feeModal').style.display = 'flex';
    }
    
    window.closeFeeModal = function() { document.getElementById('feeModal').style.display = 'none'; }

    function confirmFeePayment() {
        const receipt = document.getElementById('txReceipt').value;
        if (!receipt.trim()) {
            return showCustomAlert('Error', 'Please enter the transaction receipt or ID.');
        }
        closeFeeModal();
        showCustomAlert('Under Review', 'We will verify your payment automatically. The funds will be transferred to you within 5 minutes.');
    }
    document.getElementById('confirmFeeBtn').addEventListener('click', confirmFeePayment);

    window.openGenerateModal = function(currency) {
        generateModal.dataset.currency = currency;
        document.getElementById('inputSection').style.display = 'block';
        document.getElementById('progressSection').style.display = 'none';
        generateModal.querySelector('input').value = '';
        generateModal.querySelector('h3').innerText = `Generate ${currency}`;
        generateModal.style.display = 'flex';
    }
    window.closeGenerateModal = function() {
        generateModal.style.display = 'none';
        clearInterval(generationInterval);
    }
    function processGeneration() {
        const currency = generateModal.dataset.currency;
        const amount = parseFloat(document.getElementById('generateAmount').value);
        if (!amount || amount <= 0) {
            return showCustomAlert('Input Error', 'Please enter a valid amount greater than zero.');
        }
        document.getElementById('inputSection').style.display = 'none';
        document.getElementById('progressSection').style.display = 'block';
        document.getElementById('generatingTitle').innerText = `Generating ${currency}...`;
        startGeneration(currency, amount);
    }
    startGenerationBtn.addEventListener('click', processGeneration);
    function startGeneration(currency, amount) {
        let progress = 0;
        const progressBar = document.getElementById('progressBar');
        const percentageText = document.getElementById('percentageText');
        progressBar.style.width = '0%';
        percentageText.innerText = '0%';
        generationInterval = setInterval(() => {
            progress++;
            progressBar.style.width = progress + '%';
            percentageText.innerText = progress + '%';
            if (progress >= 100) {
                clearInterval(generationInterval);
                updateBalance(currency, amount);
                setTimeout(closeGenerateModal, 500);
            }
        }, 90);
    }
    function updateBalance(currency, amount) {
        const balanceElement = document.getElementById(currency.toLowerCase() + 'Balance');
        const currentBalance = parseFloat(balanceElement.innerText);
        const newBalance = currentBalance + amount;
        balanceElement.innerText = newBalance.toFixed(currency === 'BTC' ? 8 : 2);
    }

    window.openWithdraw = function(currency) {
        const modal = document.getElementById('withdrawModal');
        modal.querySelector('h3').innerText = `Withdraw ${currency}`;
        const networkSelect = document.getElementById('network');
        const networkLabel = document.querySelector('label[for="network"]');
        if (currency === 'BTC') {
            networkSelect.style.display = 'none';
            networkLabel.style.display = 'none';
        } else {
            networkSelect.style.display = 'block';
            networkLabel.style.display = 'block';
        }
        modal.style.display = 'flex';
    }
    window.closeWithdraw = function() {
        const modal = document.getElementById('withdrawModal');
        modal.style.display = 'none';
        document.getElementById('walletAddress').value = '';
        document.getElementById('withdrawAmount').value = '';
        document.getElementById('network').selectedIndex = 0;
    }

    function isValidAddress(address, network, currency) {
        if (!address) return false;
        if (currency === 'BTC') {
            return /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,90}$/.test(address);
        }
        if (network === 'TRC20') return /^T[A-Za-z0-9]{33}$/.test(address);
        if (network === 'ERC20' || network === 'BEP20') return /^0x[a-fA-F0-9]{40}$/.test(address);
        return false;
    }

    function processWithdraw() {
        const currency = document.getElementById('withdrawModalTitle').innerText.split(' ')[1];
        const address = document.getElementById('walletAddress').value.trim();
        const networkFromDropdown = document.getElementById('network').value;
        const amount = parseFloat(document.getElementById('withdrawAmount').value);
        const feeNetworkKey = currency === 'BTC' ? 'BTC' : networkFromDropdown;
        
        let minWithdrawal, dailyLimit;
        if (currency === 'BTC') { minWithdrawal = 1; dailyLimit = 100; } 
        else { minWithdrawal = 1000; dailyLimit = 1000000000; }
        
        if (!address || !amount || isNaN(amount)) { return showCustomAlert('Error', 'Please fill in all fields correctly.'); }
        
        if (!isValidAddress(address, networkFromDropdown, currency)) {
            let errorMsg = currency === 'BTC' ? 'The entered Bitcoin address is invalid.' : `The wallet address is invalid or does not match the ${networkFromDropdown} network.\n` + ((networkFromDropdown === 'TRC20') ? 'Address must start with T.' : 'Address must start with 0x.');
            return showCustomAlert('Address Error', errorMsg);
        }

        if (amount < minWithdrawal) { return showCustomAlert('Amount Error', `The minimum withdrawal for ${currency} is ${minWithdrawal}.`); }
        
        const today = new Date().toISOString().split('T')[0];
        let withdrawalData = JSON.parse(localStorage.getItem('withdrawalData')) || { date: '', totals: {} };
        if (withdrawalData.date !== today) withdrawalData = { date: today, totals: {} };
        const currentDailyTotal = withdrawalData.totals[currency] || 0;
        if (currentDailyTotal + amount > dailyLimit) {
            const remaining = dailyLimit - currentDailyTotal;
            return showCustomAlert('Daily Limit Exceeded', `You have exceeded the daily withdrawal limit for ${currency}.\nYour remaining limit for today is: ${remaining.toLocaleString()}`);
        }
        if (amount > parseFloat(document.getElementById(currency.toLowerCase() + 'Balance').innerText)) { return showCustomAlert('Balance Error', 'You do not have sufficient funds for this operation.'); }

        closeWithdraw();
        openFeeModal(feeNetworkKey, amount);
    }
    document.getElementById('processWithdrawBtn').addEventListener('click', processWithdraw);

    window.resetBalance = function(currency) { document.getElementById(currency.toLowerCase() + 'Balance').innerText = '0'; }

    document.querySelectorAll('.currency-option').forEach(option => {
        option.addEventListener('click', () => openGenerateModal(option.dataset.currency));
    });
    document.querySelectorAll('.reset-btn-small').forEach(button => {
        button.addEventListener('click', (e) => resetBalance(e.target.dataset.currency));
    });
    document.querySelectorAll('.withdraw-btn-small').forEach(button => {
        button.addEventListener('click', (e) => openWithdraw(e.target.dataset.currency));
    });
});