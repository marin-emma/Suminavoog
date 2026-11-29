// Koostatud Gemini AI abil ja kohandatud Marini poolt.

// Globaalsed olekumuutujad aktiivse küsimustiku, punktide, valikute ja värvi hoidmiseks
let quizData = null;       // Laetud küsimustiku JSON-andmed
let scores = {};          // Tulemuste võtmete punktisummad
let selectedAnswers = {}; // Kasutaja valikud kujul { küsimuseIndeks: valikuIndeks }
let currentQuizColor = '#F050AE'; // Juhuslikult valitud põhivärv antud küsimustikule, antud turvaline stardiväärtus

// Võimalike taustavärvide valik küsimuste kastidele
const randomColors = [
  '#33A8C7',
  '#23A6A4',
  '#6DA614', 
  '#C79A00', 
  '#D98600', 
  '#E05A57', 
  '#F050AE', 
  '#B65CE0', 
  '#9336FD', 
  '#9F45E8',
  '#C448B6',
  '#E04877',
  '#D96E18',
  '#8AA814',
  '#38A846',
  '#229AA8'
];

// Tuvastab, kas ollakse avalehel või küsimustiku lehel
const isIndexPage = document.getElementById('quiz-list-container') !== null;
const isQuizPage = document.getElementById('quiz-container') !== null;

// Avalehel laaditakse küsimustike nimekiri ja kuvatakse kaardid
if (isIndexPage) {
  fetch('data/quizzes.json')
    .then(res => res.json()) 
    .then(quizzes => {
      renderQuizCards(quizzes); 
    })
    .catch(err => {
      console.error('Viga testide nimekirja laadimisel:', err);
      document.getElementById('quiz-list-container').innerHTML = '<p>Proovi varsti uuesti, kui sa oled reflekteerinud oma valikuid.</p>';
    });
}

// Renderdab avalehele küsimustike eelvaatekaardid
function renderQuizCards(quizzes) {
  const container = document.getElementById('quiz-list-container');
  let html = `
    <h2>Küsimustikud</h2>
    <p>Täida ära mõni küsimustik ja saad teada enda kohta midagi uut.</p>
  `;

  quizzes.forEach(quiz => {
    // Lisab krediidi kihi, kui see on olemas
    const creditLine = quiz.credit
      ? `<span class="img-credit card-credit">${quiz.credit}</span>`
      : '';

    html += `
      <a href="quiz.html?test=${quiz.id}" class="quiz-preview-card">
        <div class="card-img-wrap">
          <img src="${quiz.image}" alt="${quiz.title}">
          ${creditLine}
        </div>
        <div class="card-text">
          <h3>${quiz.title}</h3>  
        </div>
      </a>
    `;
  });

  container.innerHTML = html;
}

// Küsimustiku lehel loetakse URL-ist testi nimi (?test=...), laetakse vastav JSON ja alustatakse renderdamist
if (isQuizPage) {
  const urlParams = new URLSearchParams(window.location.search);
  const testName = urlParams.get('test') || 'cats'; // Vaikimisi test, kui parameeter puudub
  const jsonPath = `data/quiz-${testName}.json`;

  fetch(jsonPath)
    .then(res => res.json())
    .then(data => {
      quizData = data; 

      // Segab iga küsimuse vastusevariandid juhuslikku järjekorda
      quizData.questions.forEach(q => {
        q.options.sort(() => Math.random() - 0.5);
      });                        

      // Täidab päise bänneri pealkirja ja kirjelduse
      document.getElementById('banner-title').innerText = quizData.title;
      document.getElementById('banner-desc').innerText = quizData.description;

      renderQuiz();
    })
    .catch(err => {
      console.error('Viga testi laadimisel:', err);
      document.getElementById('quiz-container').innerHTML = '<p>Küsimustik ei taha sind praegu.</p>';
    });
}

// Renderdab kõik küsimused ja nende vastusevariandid
function renderQuiz() {
  const container = document.getElementById('quiz-container');
  let html = '';

  // Valib küsimustikule ühe juhusliku värvi
  currentQuizColor = randomColors[Math.floor(Math.random() * randomColors.length)];

  quizData.questions.forEach((q, qIndex) => {
    html += `
      <div class="question-block" id="q-${qIndex}">
        <div class="question-box" style="background-color: ${currentQuizColor}; color: #FFFFFF;">
          <h3 class="question-title">${q.text}</h3>
        </div>

        <div class="options-grid">
          ${q.options.map((opt, optIndex) => {
            // Kui valikul on pilt, kasutatakse taustapildina; muidu ühtlast värvitausta
            const btnStyle = opt.image 
              ? `style="background-image: url('${opt.image}');"` 
              : `style="background-color: ${currentQuizColor}; color: #FFFFFF;"`;
            const btnClass = opt.image ? 'option-btn has-option-img' : 'option-btn';

            // Näitab pildi krediiti ainult siis, kui valikul on pilt ja krediit olemas
            const creditHtml = (opt.image && opt.credit)
              ? `<span class="img-credit">${opt.credit}</span>`
              : '';

            return `
              <button type="button" class="${btnClass}" ${btnStyle} onclick="selectOption(${qIndex},${optIndex})">
                ${creditHtml}
                <span class="option-text">${opt.text}</span>
              </button>
            `;
          }).join('')} 
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

// Käsitleb vastusevariandi valimist, uuendab valitud olekut ja kontrollib, kas kõik küsimused on vastatud
function selectOption(qIndex, optIndex) {
  selectedAnswers[qIndex] = optIndex;

  const questionBlock = document.getElementById(`q-${qIndex}`);
  const gridEL = questionBlock.querySelector('.options-grid');
  gridEL.classList.add('has-selection');

  // Märgib valitud nupu aktiivseks ja eemaldab valiku teistelt sama küsimuse nuppudelt
  const buttons = questionBlock.querySelectorAll('.option-btn');
  buttons.forEach(btn => btn.classList.remove('selected'));
  buttons[optIndex].classList.add('selected');

  calculateScores();

  const totalQuestions = quizData.questions.length;
  const answeredQuestions = Object.keys(selectedAnswers).length;

  // Kuvab lõpptulemuse kohe, kui kõik küsimused on vastatud
  if (answeredQuestions === totalQuestions) {
    showResult();
  }
}

// Arvutab kõigi tulemuste punktisummad valitud vastuste põhjal
function calculateScores() {
  scores = {}; 

  // Nullib punktid iga võimaliku tulemuse jaoks
  Object.keys(quizData.results).forEach(key => {
    scores[key] = 0;
  });

  // Liidab valitud vastuste punktid vastavatele tulemustele
  Object.entries(selectedAnswers).forEach(([qIndex, optIndex]) => {
    const option = quizData.questions[qIndex].options[optIndex];

    if (option.scores) {
      Object.entries(option.scores).forEach(([resultKey, points]) => {
        if (scores[resultKey] !== undefined) {
          scores[resultKey] += points; 
        }
      });
    }
  });
}

// Leiab kõrgeima skooriga tulemuse (viigi korral juhuslikult) ja kuvab tulemuse kaardi
function showResult() {
  const maxScore = Math.max(...Object.values(scores));
  const topKeys = Object.keys(scores).filter(key => scores[key] === maxScore);

  const randomIndex = Math.floor(Math.random() * topKeys.length);
  const winningKey = topKeys[randomIndex];

  const result = quizData.results[winningKey];

  // Täidab tulemuse pealkirja, pildi ja kirjelduse
  const resultTitle = document.getElementById('result-title');
  resultTitle.innerText = result.title;

  document.getElementById('result-image').src = result.image;

  const resultDescription = document.getElementById('result-description');
  resultDescription.innerText = result.description;

  // Eemaldab eelmise krediidi ja lisab uue, kui see on olemas
  const resultImgBox = document.querySelector('.result-image-box');
  const oldCredit = resultImgBox.querySelector('.img-credit');
  if (oldCredit) oldCredit.remove();

  if (result.credit) {
    const creditSpan = document.createElement('span');
    creditSpan.className = 'img-credit';
    creditSpan.innerHTML = result.credit;
    resultImgBox.appendChild(creditSpan);
  }

  // Sobitab tulemuse kasti värvid käimasoleva küsimustiku värviga
  const resultContainer = document.getElementById('result-container');

  resultContainer.style.backgroundColor = currentQuizColor;
  resultContainer.style.border = currentQuizColor;
  resultContainer.style.color = '#FFFFFF';

  resultTitle.style.backgroundColor = '#FFFFFF';
  resultTitle.style.color = '#1A1A1A';

  resultDescription.style.backgroundColor = '#FFFFFF';
  resultDescription.style.color = '#1A1A1A';

  // Teeb tulemuse nähtavaks ja kerib sujuvalt selle juurde
  resultContainer.classList.remove('hidden');
  resultContainer.scrollIntoView({ behavior: 'smooth' });
}