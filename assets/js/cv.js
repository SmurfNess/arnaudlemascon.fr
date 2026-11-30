document.addEventListener('DOMContentLoaded', function () {
    const positionContainer = document.getElementById('POSITIONS');
    const certifListElement = document.getElementById("CERTIFLIST");
    const diplomasListElement = document.getElementById("DIPLOMASLIST");
    const trigramContainer = document.getElementById("TRG");
    const jsonUrl = 'https://arnaudlemascon.fr/assets/json/data.json';
    let currentLanguage = 'fr'; // Langue par défaut


    // Fonction pour charger les données JSON
    function loadData() {
        return fetch(jsonUrl)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Erreur lors du chargement des données JSON.');
                }
                return response.json();
            });
    }

    // Fonction pour générer le trigramme à partir du prénom et du nom
    function generateTrigram(info) {
        const firstName = info.firstName;
        const lastName = info.lastName;

        // Première lettre du prénom et les deux premières lettres du nom de famille
        const trigram = firstName[0].toUpperCase() + lastName.slice(0, 2).toUpperCase();

        return trigram;
    }

    // Fonction pour obtenir la position dans la langue sélectionnée
    function getPositionInLanguage(info, language) {
        return info.position[language] || info.position['fr']; 
    }

    function updateLanguages(languagesData) {
        const languagesElement = document.getElementById("LANGUAGES");
        languagesElement.innerHTML = ''; // Réinitialiser le conteneur
    
        const ul = document.createElement("ul"); // Créer une liste
    
        for (const langCode in languagesData) {
            if (languagesData.hasOwnProperty(langCode)) {
                const languageInfo = languagesData[langCode][0]; 
                const description = languageInfo.description[currentLanguage] || languageInfo.description['fr'];
                const level = languageInfo.level[currentLanguage] || languageInfo.level['fr'];
    
                const li = document.createElement("li"); // Créer un élément de liste
                li.innerHTML = `${description}: ${level}`;
                ul.appendChild(li);
            }
        }
    
        languagesElement.appendChild(ul); // Ajouter la liste au conteneur
    }
    

    function updateExperienceAndXPPRO(positionsData, translationsData, currentLanguage) {
        const now = new Date();
    
        // Trouver la position la plus ancienne et la plus récente
        let oldestPositionDate = null;
        let newestPositionDate = null;
        let oldestPosition = null;
        let newestPosition = null;
    
        // Parcourir les années et les positions pour trouver les dates de début et les positions
        Object.keys(positionsData).forEach(year => {
            positionsData[year].forEach(item => {
                const beginningDate = item.beginning;
                const [day, month, year] = beginningDate.split('/'); // Découper la date
    
                // Convertir en objet Date
                const positionDate = new Date(`${year}-${month}-${day}`);
    
                // Comparer pour trouver la position la plus ancienne et la plus récente
                if (!oldestPositionDate || positionDate < oldestPositionDate) {
                    oldestPositionDate = positionDate;
                    oldestPosition = item; // Position la plus ancienne
                }
    
                if (!newestPositionDate || positionDate > newestPositionDate) {
                    newestPositionDate = positionDate;
                    newestPosition = item; // Position la plus récente
                }
            });
        });
    
        // Fonction pour calculer l'expérience en années et mois
        function calculateExperience(beginningDate) {
            const startDate = new Date(beginningDate);
            const diffInTime = now - startDate; // Différence en millisecondes
            const diffInMonths = diffInTime / (1000 * 3600 * 24 * 30); // Convertir en mois
            const years = Math.floor(diffInMonths / 12); // Nombre d'années
            const months = Math.floor(diffInMonths % 12); // Nombre de mois restants
            return { years, months };
        }

        const txp1 = translationsData.XP1[currentLanguage] || translationsData.XP1['fr'];
        const txp2 = translationsData.XP2[currentLanguage] || translationsData.XP2['fr'];
        const txp3 = translationsData.XP3[currentLanguage] || translationsData.XP3['fr'];
        console.log(txp1, txp2,txp3);
    
        // Calcul de l'expérience pour la position la plus ancienne
        const oldestExperience = calculateExperience(oldestPositionDate);
        const experienceText = `${oldestExperience.years} ${txp1} ${oldestExperience.months} ${txp2}`;
        document.getElementById('EXPERIENCE').textContent = experienceText;
    
        // Calcul de l'expérience pour la position la plus récente
        const newestExperience = calculateExperience(newestPositionDate);
        const positionText = newestPosition.position[currentLanguage] || newestPosition.position['fr']; // Récupérer la position dans la langue actuelle
        const xpproText = `dont ${newestExperience.years} ${txp1} ${newestExperience.months} ${txp3} ${positionText}`;
        document.getElementById('XPPRO').textContent = xpproText;
    }

    function updateWords(personInfo) {
        // Récupérer les valeurs dans la langue choisie
        const values = personInfo.values[currentLanguage] || personInfo.values['fr']; // Par défaut en français si la langue n'est pas disponible
        const quality = personInfo.quality[currentLanguage] || personInfo.quality['fr']; // Par défaut en français si la langue n'est pas disponible
    //*${quality} : 
        const valuesText = `${values.join(' \u2014 ')}.`;
        document.getElementById('WORDS').textContent = valuesText;
    }

    function updateDisponibility(personInfo) {
        const disponibility = personInfo.disponibility; // Récupérer la disponibilité
        const textdispo = personInfo.textDisponibility[currentLanguage] || personInfo.textDisponibility['fr'];
        const disponibilityText = `<span class="redfocus">${textdispo} ${disponibility}</span>`;
        document.getElementById('DISPONIBILITY').innerHTML = disponibilityText;  // Utiliser innerHTML
    }
    

    function updatePositions(positionsData) {
        const bestPositionContainer = document.getElementById('BESTPOSITION');
        const positionContainer = document.getElementById('POSITIONS');
        bestPositionContainer.innerHTML = ''; // Réinitialiser le conteneur de la best position
        positionContainer.innerHTML = ''; // Réinitialiser le conteneur des autres positions
    
        // Trier les années dans l'ordre décroissant
        const sortedYears = Object.keys(positionsData).sort().reverse();
    
        let bestPositions = []; // Contenir toutes les positions "bestposition" à afficher
    
        function calculateDuration(beginningDate, endingDate = null) {
            const start = new Date(beginningDate);
            if (endingDate) {
                const end = new Date(endingDate);
                const monthsDifference = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
                const extraMonths = end.getDate() >= start.getDate() ? 0 : -1;
                const totalMonths = monthsDifference + extraMonths;
                const years = Math.floor(totalMonths / 12);
                const months = totalMonths % 12;
                return years > 0 ? `${years} an(s) ${months} mois` : `${months} mois`;
            } else {
                const now = new Date();
                const monthsDifference = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
                return `${Math.ceil(monthsDifference / 12)}`;
            }
        }
    
        sortedYears.forEach(year => {
            positionsData[year].slice().reverse().forEach(item => {
                const positionElement = document.createElement('div');
                positionElement.classList.add('position-card');
    
                const beginningDate = item.beginning || 'N/A';
                const endingDate = item.ending && item.ending !== 'Present' 
                    ? item.ending 
                    : currentLanguage === 'fr' ? 'Aujourd\'hui' : currentLanguage === 'sp' ? 'hoy' : 'now';
    
                let duration = calculateDuration(beginningDate, endingDate === 'Present' ? null : endingDate);
    
                // Si la position est une "bestposition", l'ajouter à la liste
                if (item.bestposition === "yes") {
                    bestPositions.push(item);
                }
    
                // Vérifier si item.Activity existe avant d'afficher la liste
                const activities = item.Activity && (item.Activity[currentLanguage] || item.Activity['en']) || [];
                const activityList = activities.length > 0
                    ? `<ul>${activities.map(task => `<li> - ${task}</li>`).join('')}</ul>`
                    : `<p>(Aucune tâche disponible)</p>`;
    
                // Extraire les technologies et les formater sous forme de chaîne
                const allTechnologies = [];
                item.techno.forEach(techGroup => {
                    Object.values(techGroup).forEach(techArray => {
                        techArray.forEach(tech => {
                            allTechnologies.push(tech.title); 
                        });
                    });
                });
    
                const techNames = allTechnologies.join(", ");
    
                positionElement.innerHTML = `
                    <ul class="card-enterprise">
                        <li>
                            <div class="position highfocus">${item.position[currentLanguage] || item.position['fr']}</div>
                            <div class="filiale">
                                <span class="focus">${item.enterprise} </span> <span class="smallfocus">${item.text[0].boss[currentLanguage] || item.boss[0].client['fr']}  ${item.client}</span> 
                                <span class="darksmallfocus">&mdash; ${item.beginning} - ${endingDate}</span>
                            </div>
                            <div class="context">
                                <span class="darkfocus">${item.text[0].context[currentLanguage] || item.text[0].context['fr']}</span>
                                ${item.storytelling[currentLanguage] || item.storytelling['en']}
                            </div>
                            <div class="tasks">
                                <span class="darkfocus">${item.text[0].task[currentLanguage] || item.text[0].task['fr']}</span>
                                ${activityList} <!-- Liste des tâches/activités -->
                            </div>
                            <div class="context">
                                <span class="darkfocus">${item.text[0].tech[currentLanguage] || item.text[0].tech['fr']} </span>: ${techNames}
                            </div>
                        </li>
                    </ul>
                `;
                positionContainer.appendChild(positionElement);
            });
        });
    
        // Afficher toutes les bestPositions et leurs activités (pas de storytelling ici)
        bestPositions.forEach(item => {
            const positionElement = document.createElement('div');
            positionElement.classList.add('best-position');
            const positionName = item.position[currentLanguage] || item.position['en'];
            const enterprise = item.enterprise;
    
            // Extraire les technologies et les formater sous forme de chaîne pour bestPosition
            const allTechnologiesBestPosition = [];
            item.techno.forEach(techGroup => {
                Object.values(techGroup).forEach(techArray => {
                    techArray.forEach(tech => {
                        allTechnologiesBestPosition.push(tech.title); // Ajouter chaque titre de technologie à la liste
                    });
                });
            });
    
            const techNamesBestPosition = allTechnologiesBestPosition.join(", "); // Concaténer les technologies avec des virgules
    
            // Récupérer les activités de la bestPosition
            const bestPositionTasks = item.Activity && (item.Activity[currentLanguage] || item.Activity['en']) || [];
            const bestPositionTaskList = bestPositionTasks.length > 0
                ? `<ul>${bestPositionTasks.map(task => `<li> ${task}</li>`).join('')}</ul>`
                : `<p>(Aucune tâche disponible)</p>`;
    
            positionElement.innerHTML = `
                <div class="position-header">
                    <div id="T-BP"></div>
                    <h5>${enterprise}: <span class="redfocus">${positionName}</span></h5>
                </div>
                
                <div class="position-tasks">
                    ${bestPositionTaskList} <!-- Afficher les activités de la bestPosition -->
                </div>
                
                <div class="position-tech">
                    <p class="whitefocus"><strong>Technologies :</strong> ${techNamesBestPosition}</p> <!-- Affichage des technologies pour bestPosition -->
                </div>
            `;
    
            bestPositionContainer.appendChild(positionElement);
        });
    }
    
    
    
    

    function updateSkills(competencesData) {
        const container = document.getElementById("SKILLS");
        container.innerHTML = '';  // Réinitialiser le conteneur
    
        const columnsContainer = document.createElement("div");
        columnsContainer.style.display = "flex";
        columnsContainer.style.justifyContent = "space-between";
    
        const leftColumn = document.createElement("ul");
        const rightColumn = document.createElement("ul");
        
        leftColumn.style.display = rightColumn.style.display = "flex";
        leftColumn.style.flexDirection = rightColumn.style.flexDirection = "column";
        leftColumn.style.gap = rightColumn.style.gap = "5px";
        leftColumn.style.width = rightColumn.style.width = "48%";
    
        competencesData.slice(0, 10).forEach(({ nom, niveau }, index) => {
            const li = document.createElement("li");
    
            // Créer un div pour la ligne contenant le nom et la jauge
            const competenceLineDiv = document.createElement("div");
            competenceLineDiv.classList.add("competence-line", "row");
    
            // Créer un div pour afficher le nom de la compétence
            const competenceNameDiv = document.createElement("div");
            competenceNameDiv.classList.add("competence-name", "col-8");
            competenceNameDiv.innerHTML = `${nom[currentLanguage]}`;
    
            // Créer la jauge de niveau
            const niveauDiv = document.createElement("div");
            niveauDiv.classList.add("niveau", "col-4");
    
            for (let i = 0; i < 5; i++) {
                const circle = document.createElement("div");
                circle.classList.add("circle");
                if (i < Math.round(niveau / 20)) {
                    circle.classList.add("filled");
                }
                niveauDiv.appendChild(circle);
            }
    
            // Ajouter le nom et la jauge dans la ligne
            competenceLineDiv.appendChild(competenceNameDiv);
            competenceLineDiv.appendChild(niveauDiv);
    
            // Ajouter la ligne à l'élément li
            li.appendChild(competenceLineDiv);
    
            // Ajouter aux colonnes
            if (index < 4) {
                leftColumn.appendChild(li);
            } else {
                rightColumn.appendChild(li);
            }
        });
    
        columnsContainer.appendChild(leftColumn);
        columnsContainer.appendChild(rightColumn);
        container.appendChild(columnsContainer);
    }
    
    
    
    function updateCertif(certifData) {
        const certifContainer = document.getElementById("CERTIFLIST");
        let certifList = [];
    
        Object.keys(certifData).forEach(certKey => {
            certifData[certKey].forEach(cert => {
                if (cert.status === "earn") {
                    const date = cert.year ? `<span class="focus">${cert.year}</span>` : "";
                    const name = cert.name[currentLanguage] || cert.name.en;
                    const grade = cert.grade ? `<!-- - ${cert.grade}-->` : "";
    
                    certifList.push({
                        date: cert.year || "01/01/1900", // Date bidon pour tri si absente
                        text: `<li>${date} ${name} ${grade}</li>`.trim()
                    });
                }
            });
        });
    
        // Trier les certificats du plus récent au plus ancien
        certifList.sort((a, b) => new Date(b.date) - new Date(a.date));
    
        // Insérer dans le HTML
        certifContainer.innerHTML = certifList.map(cert => `${cert.text}`).join("");
    }
    
    
    
    function updateDiplomas(diplomasData) {
        diplomasListElement.innerHTML = '';  // Réinitialiser le conteneur
    
        for (const key in diplomasData) {
            if (diplomasData.hasOwnProperty(key)) {
                diplomasData[key].forEach(item => {
                    diplomasListElement.innerHTML += `
                        <div class="container-diplomas">
                            <span class="focus">${item.start} - ${item.year}</span> ${item.schooltg} / ${item.name} <br><span class="diplomadesc">${item.description[currentLanguage]}</span> 
                        </div>
                    `;
                });
            }
        }
    }

    function updateSoftSkills(softSkillsData) {
        const softSkillsElement = document.getElementById("SOFTSKILLS");
        softSkillsElement.innerHTML = ''; 
    
        if (softSkillsData && softSkillsData[currentLanguage]) {
            const softSkills = softSkillsData[currentLanguage]; 
            const ul = document.createElement("ul"); // Créer une liste
    
            softSkills.forEach(skill => {
                const li = document.createElement("li"); // Créer un élément de liste
                li.textContent = skill;
                ul.appendChild(li);
            });
    
            softSkillsElement.appendChild(ul); // Ajouter la liste au conteneur
        } else {
            softSkillsElement.innerHTML = "Soft Skills non disponibles pour cette langue.";
        }
    }
    
    
function updateTextElements(translationsData) {
    document.getElementById("T-SKILLS").textContent = 
        translationsData["SKILLS"][currentLanguage] || translationsData["SKILLS"]["en"];
    
    document.getElementById("T-SOFTSKILLS").textContent = 
        translationsData["SOFTSKILLS"][currentLanguage] || translationsData["SOFTSKILLS"]["en"];
    
    document.getElementById("T-LANGUAGES").textContent = 
        translationsData["LANGUAGES"][currentLanguage] || translationsData["LANGUAGES"]["en"];
    
    document.getElementById("T-DIPLOMAS").textContent = 
        translationsData["DIPLOMAS"][currentLanguage] || translationsData["DIPLOMAS"]["en"];
    
    document.getElementById("T-CERTIF").textContent = 
        translationsData["CERTIFICAT"][currentLanguage] || translationsData["CERTIFICAT"]["en"];
    
    document.getElementById("T-POSITIONS").textContent = 
        translationsData["POSITIONS"][currentLanguage] || translationsData["POSITIONS"]["en"];

        document.getElementById("T-BP").textContent = 
        translationsData["BP"][currentLanguage] || translationsData["BP"]["en"];
}


    // Fonction pour mettre à jour le contenu
    function updateContent(data) {
        const positionsData = data.POSITIONS[0];
        const certifData = data.CERTIF[0];
        const diplomasData = data.DIPLOMAS[0];
        const competences = data.CAPGEMINI[0].SKILLS; 
        // Utilisation du trigramme et de la position
        const personInfo = data.CAPGEMINI[0].INFO; // On récupère l'info de la première personne
        const trigram = generateTrigram(personInfo); // On génère le trigramme
        const position = getPositionInLanguage(personInfo, currentLanguage); // On récupère la position dans la bonne langue
        const translationsData = data.CAPGEMINI[0].TRANSLATIONS;

        // Mettre à jour le contenu de la div TRG avec le trigramme + position
        trigramContainer.innerHTML = `<strong>${trigram}</strong> &mdash; ${position}`;
        const softSkillsData = data.CAPGEMINI[0].SOFTSKILLS; // Récupérer les soft skills depuis le JSON
        const languagesData = data.LANGUAGES[0]; // Récupérer les données des langues depuis le JSON

        // Appel de la fonction en passant les compétences et les données de langue
        updateSkills(competences);
        updateLanguages(languagesData); // Mettre à jour l'affichage des langues
        updateSoftSkills(softSkillsData); // Mettre à jour l'affichage des soft skills
        updatePositions(positionsData);
        updateExperienceAndXPPRO(positionsData, translationsData, currentLanguage);
        updateWords(personInfo);  
        updateDisponibility(personInfo);
        updateDiplomas(diplomasData);
        updateCertif(certifData);
        updateTextElements(translationsData);
        console.log(data);
    }

    // Gestion du changement de langue via les boutons radio
    const languageRadios = document.querySelectorAll('input[name="language"]');
    languageRadios.forEach(radio => {
        radio.addEventListener('change', function () {
            switch (this.value) {
                case 'fr':
                    currentLanguage = 'fr';
                    break;
                case 'es':
                    currentLanguage = 'sp';
                    break;
                case 'gb':
                    currentLanguage = 'en';
                    break;
                default:
                    currentLanguage = 'en';
            }
            // Recharger le contenu avec la nouvelle langue
            loadData().then(updateContent).catch(console.error);
        });
    });

    // Charger les données au chargement de la page
    loadData()
        .then(updateContent)
        .catch(error => {
            console.error('Erreur lors du chargement initial:', error);
        });

 
});
