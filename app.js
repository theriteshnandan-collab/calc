// Premium Glass Calculator Logic

/* --- CONSTANTS & STATE --- */
const historyList = document.getElementById('history-list');
const currentDisplay = document.getElementById('current-val');
const historyDisplay = document.getElementById('history-val');
const sciToggle = document.getElementById('scientific-toggle');
const themeToggle = document.getElementById('theme-toggle');
const sciOps = document.getElementById('sci-ops');

let expression = "";
let lastResult = "";
let audioCtx = null;

// History Limit
const MAX_HISTORY = 10;

/* --- INITIALIZATION --- */
document.addEventListener('DOMContentLoaded', () => {
    loadHistory();
    setupEventListeners();
    applyThemeFromStorage();
});

function setupEventListeners() {
    // Buttons
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            handleInput(btn);
            initAudio(); // Ensure context is resumed
        });
    });

    // Toggles
    sciToggle.addEventListener('change', () => {
        sciOps.classList.toggle('hidden');
        playSound('func');
    });

    themeToggle.addEventListener('change', () => {
        document.body.classList.toggle('light-mode');
        const isLight = document.body.classList.contains('light-mode');
        localStorage.setItem('theme', isLight ? 'light' : 'dark');
        playSound('func');
    });
}

/* --- LOGIC --- */
function handleInput(btn) {
    const num = btn.dataset.num;
    const op = btn.dataset.op;
    const actionId = btn.id;

    if (num !== undefined) {
        appendNumber(num);
        playSound('num');
    } else if (op !== undefined) {
        handleOperator(op);
    } else if (actionId === 'equals-btn') {
        calculate();
        playSound('func');
    }
}

function appendNumber(num) {
    if (lastResult) {
        // specific case: if starting fresh after a result
        expression = "";
        lastResult = "";
    }
    expression += num;
    updateDisplay();
}

function handleOperator(op) {
    if (lastResult && expression === "") {
        expression = lastResult; // Continue with previous result
        lastResult = "";
    }

    switch(op) {
        case 'clear':
            expression = "";
            lastResult = "";
            currentDisplay.innerText = "0";
            historyDisplay.innerText = "";
            playSound('clear');
            return;
        case 'del':
            expression = expression.slice(0, -1);
            playSound('del');
            break;
        case 'sin':
        case 'cos':
        case 'tan':
        case 'log':
        case 'ln':
        case 'sqrt':
            expression += `${op}(`;
            playSound('op');
            break;
        case 'pow':
            expression += '^';
            playSound('op');
            break;
        case 'pi':
            expression += 'π';
            playSound('op');
            break;
        default:
            // Basic ops
            expression += op;
            playSound('op');
            break;
    }
    updateDisplay();
}

function updateDisplay() {
    // Beautify display (replace internal syntax with readable symbols)
    let displayExp = expression
        .replace(/\*/g, '×')
        .replace(/\//g, '÷')
        .replace(/sqrt/g, '√')
        .replace(/pi/g, 'π')
        .replace(/\^/g, '^');
    
    currentDisplay.innerText = displayExp || "0";
}

function calculate() {
    if (!expression) return;

    let evalExp = expression
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/\^/g, '**')
        .replace(/π/g, 'Math.PI')
        .replace(/sin\(/g, 'Math.sin(')
        .replace(/cos\(/g, 'Math.cos(')
        .replace(/tan\(/g, 'Math.tan(')
        .replace(/log\(/g, 'Math.log10(')
        .replace(/ln\(/g, 'Math.log(')
        .replace(/sqrt\(/g, 'Math.sqrt(');

    try {
        // Safe-ish evaluation
        const result = new Function('return ' + evalExp)();
        
        // Format Result
        const formattedResult = parseFloat(result.toFixed(8)).toString();

        addToHistory(expression, formattedResult);
        
        historyDisplay.innerText = expression + " =";
        currentDisplay.innerText = formattedResult;
        
        lastResult = formattedResult;
        expression = "";
    } catch (e) {
        currentDisplay.innerText = "Error";
        playSound('clear');
        expression = "";
    }
}

/* --- HISTORY & PERSISTENCE --- */
function addToHistory(exp, res) {
    const item = { exp, res, date: new Date().toLocaleTimeString() };
    
    // Get existing
    let history = getHistoryFromCookie();
    history.unshift(item);
    if (history.length > MAX_HISTORY) history.pop();
    
    saveHistoryToCookie(history);
    renderHistory(history);
}

function saveHistoryToCookie(history) {
    // Basic encoding
    const json = JSON.stringify(history);
    // Set cookie for 30 days
    const d = new Date();
    d.setTime(d.getTime() + (30*24*60*60*1000));
    let expires = "expires="+ d.toUTCString();
    document.cookie = "calcHistory=" + encodeURIComponent(json) + ";" + expires + ";path=/";
}

function getHistoryFromCookie() {
    let name = "calcHistory=";
    let decodedCookie = decodeURIComponent(document.cookie);
    let ca = decodedCookie.split(';');
    for(let i = 0; i <ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) == ' ') {
            c = c.substring(1);
        }
        if (c.indexOf(name) == 0) {
            try {
                return JSON.parse(c.substring(name.length, c.length));
            } catch (e) { return []; }
        }
    }
    return [];
}

function loadHistory() {
    const history = getHistoryFromCookie();
    renderHistory(history);
}

function renderHistory(history) {
    historyList.innerHTML = "";
    history.forEach(item => {
        const li = document.createElement('li');
        li.innerText = `${item.exp} = ${item.res}`;
        historyList.appendChild(li);
    });
}

function applyThemeFromStorage() {
    const theme = localStorage.getItem('theme');
    if (theme === 'light') {
        document.body.classList.add('light-mode');
        themeToggle.checked = false; 
    } else {
        document.body.classList.remove('light-mode');
        themeToggle.checked = true;
    }
}

/* --- AUDIO SYNTHESIS --- */
function initAudio() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playSound(type) {
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    switch (type) {
        case 'num':
            // Soft "glass" tink
            osc.type = 'sine';
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
            break;

        case 'op':
            // Deeper click
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(400, now);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
            break;

        case 'func':
            // Higher confirm sound
            osc.type = 'sine';
            osc.frequency.setValueAtTime(600, now);
            osc.frequency.linearRampToValueAtTime(1200, now + 0.1);
            gainNode.gain.setValueAtTime(0.05, now);
            gainNode.gain.linearRampToValueAtTime(0, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
            break;
            
        case 'del':
            // Short scrape/noise
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
            gainNode.gain.setValueAtTime(0.05, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
            break;

        case 'clear':
            // Sliding down
            osc.type = 'square';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(50, now + 0.3);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.linearRampToValueAtTime(0, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
            break;
    }
}
