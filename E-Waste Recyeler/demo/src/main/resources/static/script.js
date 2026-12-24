const URL = "./model/";
let model, webcam, modelConfig;
let isWebcamOn = false;
let currentPrediction = "";
let myChart = null;
let allHistoryData = []; 
let lastPredictTime = 0; // The CPU Lag Fixer

function authHeaders() {
    const token = localStorage.getItem("userToken");
    return token ? { "Authorization": `Bearer ${token}` } : {};
}

async function init() {
    try {
        const [versionResponse, metadataResponse] = await Promise.all([
            fetch(URL + "model_version.json"),
            fetch(URL + "metadata.json")
        ]);
        modelConfig = await versionResponse.json();
        const metadata = await metadataResponse.json();
        if (JSON.stringify(modelConfig.labels) !== JSON.stringify(metadata.labels)) {
            throw new Error("Model labels do not match the version manifest.");
        }
        model = await tmImage.load(URL + "model.json", URL + "metadata.json");
    } catch (e) {
        console.error("Error loading model", e);
    }
}

function switchTab(tab) {
    document.getElementById("scanner-view").classList.toggle("hidden", tab !== 'scanner');
    document.getElementById("history-view").classList.toggle("hidden", tab !== 'history');
    
    document.getElementById("tab-scanner").classList.toggle('active', tab === 'scanner');
    document.getElementById("tab-history").classList.toggle('active', tab === 'history');
}

// --- SCANNER LOGIC ---
async function startWebcam() {
    document.getElementById("uploaded-image").style.display = "none";
    document.getElementById("result-box").classList.add("hidden");
    document.getElementById("capture-btn").classList.remove("hidden");
    const flip = true; 
    webcam = new tmImage.Webcam(300, 300, flip); 
    await webcam.setup(); 
    await webcam.play();
    isWebcamOn = true;
    
    const container = document.getElementById("webcam-container");
    container.innerHTML = "";
    container.appendChild(webcam.canvas);
    container.classList.add("scanning"); 
    
    window.requestAnimationFrame(loop);
}

async function loop() {
    if (isWebcamOn) {
        webcam.update();
        const currentTime = Date.now();
        if (currentTime - lastPredictTime > 200) {
            await predict(webcam.canvas);
            lastPredictTime = currentTime; 
        }
        window.requestAnimationFrame(loop);
    }
}

async function handleFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    isWebcamOn = false; if(webcam) await webcam.stop();
    
    const container = document.getElementById("webcam-container");
    container.innerHTML = "";
    container.classList.remove("scanning"); 
    
    const img = document.getElementById("uploaded-image");
    img.src = window.URL.createObjectURL(file);
    img.style.display = "block";
    document.getElementById("capture-btn").classList.remove("hidden");
    
    img.onload = async function() { 
        await predict(img); 
    }
}

async function predict(imageSource) {
    if (!model) return;
    const prediction = await model.predict(imageSource);
    let bestMatch = prediction.reduce((prev, current) => (prev.probability > current.probability) ? prev : current);
    
    const threshold = modelConfig?.confidenceThreshold ?? 0.85;
    if (bestMatch.probability >= threshold
            && modelConfig?.labels.includes(bestMatch.className)) {
        document.getElementById("label").innerText = bestMatch.className;
        currentPrediction = bestMatch.className;
    } else {
        document.getElementById("label").innerText =
            modelConfig?.unknownState ?? "Unknown or uncertain";
        currentPrediction = "";
    }
}

async function saveToHistory() {
    if (!currentPrediction) {
        alert("Hold steady until the AI recognizes the item!");
        return;
    }
    // Fetches data AND saves to your MySQL Database instantly
    const response = await fetch(
        `/api/waste?item=${encodeURIComponent(currentPrediction)}&_=${Date.now()}`,
        { headers: authHeaders() });
    if (!response.ok) throw new Error("Unable to save scan.");
    const data = await response.json();
    
    document.getElementById("result-box").classList.remove("hidden");
    document.getElementById("item-name").innerText = data.name;
    document.getElementById("instructions").innerText = data.recyclingSteps;
    
    const alertBox = document.getElementById("alert-box");
    alertBox.className = data.isHazardous ? "alert alert-danger fw-bold" : "alert alert-success fw-bold";
    alertBox.innerText = data.isHazardous ? "⚠️ HAZARDOUS: " + data.dangerDetails : "✅ SAFE: " + data.dangerDetails;
    
    const list = document.getElementById("comp-list");
    list.innerHTML = "";
    data.components.forEach(c => {
        let li = document.createElement("li"); li.innerText = c; list.appendChild(li);
    });
}

// --- GAMIFIED HISTORY LOGIC ---
async function loadHistory() {
    switchTab('history');
    
    const response = await fetch('/api/history?_=' + Date.now(), {
        headers: authHeaders()
    });
    if (!response.ok) throw new Error("Unable to load history.");
    allHistoryData = await response.json();
    
    if (document.getElementById("impact-gold")) {
        document.getElementById("impact-gold").innerText = "Not available";
        document.getElementById("impact-co2").innerText = "Not available";
        document.getElementById("impact-plastic").innerText = "Not available";
        document.getElementById("bar-gold").style.width = "0%";
        document.getElementById("bar-co2").style.width = "0%";
        document.getElementById("bar-plastic").style.width = "0%";

        // --- LEVEL CALCULATION LOGIC ---
        const totalScans = allHistoryData.length;
        let level = 1;
        let title = "Earth Novice 🌱";
        let nextGoal = 5;

        if (totalScans >= 50) { level = 5; title = "Global Savior 🌍"; nextGoal = "Max"; }
        else if (totalScans >= 25) { level = 4; title = "Recycling Master 🏆"; nextGoal = 50; }
        else if (totalScans >= 10) { level = 3; title = "Eco Warrior ⚔️"; nextGoal = 25; }
        else if (totalScans >= 5) { level = 2; title = "Sustainability Hero 🦸"; nextGoal = 10; }

        if (document.getElementById("user-level-badge")) {
            document.getElementById("user-level-badge").innerHTML = `🌟 Level ${level}: ${title}`;
        }
        
        if (document.getElementById("level-subtitle")) {
            if (nextGoal !== "Max") {
                let scansLeft = nextGoal - totalScans;
                document.getElementById("level-subtitle").innerText = `Scan ${scansLeft} more item${scansLeft > 1 ? 's' : ''} to reach Level ${level + 1}!`;
            } else {
                document.getElementById("level-subtitle").innerText = `🎉 You have reached the maximum level!`;
            }
        }
    }

    const today = new Date().toISOString().split('T')[0];
    if (document.getElementById("report-date") && !document.getElementById("report-date").value) {
        document.getElementById("report-date").value = today;
    }
    
    drawOverallChart();
    filterReports(); 
}

function drawOverallChart() {
    let deviceCounts = {};
    allHistoryData.forEach(r => { 
        let name = r.itemName || r.item_name;
        deviceCounts[name] = (deviceCounts[name] || 0) + 1; 
    });
    const labels = Object.keys(deviceCounts);
    const values = Object.values(deviceCounts);
    const total = allHistoryData.length || 1;
    
    const labelsWithPct = labels.map((label, index) => {
        let pct = ((values[index] / total) * 100).toFixed(1);
        return `${label} (${pct}%)`;
    });
    
    const ctx = document.getElementById('myChart');
    if (myChart) myChart.destroy();
    myChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labelsWithPct,
            datasets: [{ data: values, backgroundColor: ['#007bff', '#28a745', '#dc3545', '#ffc107', '#17a2b8'] }]
        }
    });
}

// RESTORED: Table Filtering Logic
function filterReports() {
    const reportDateElement = document.getElementById("report-date");
    if (!reportDateElement) return;
    
    const selectedDate = reportDateElement.value;
    if (!selectedDate) return;
    
    const selectedMonth = selectedDate.substring(0, 7);
    const selectedYear = selectedDate.substring(0, 4);
    
    const dailyData = allHistoryData.filter(r => (r.timestamp || "").startsWith(selectedDate));
    const dailyTable = document.getElementById("daily-table");
    if (dailyTable) dailyTable.innerHTML = "";
    
    const noDataMsg = document.getElementById("no-daily-data");
    if (dailyData.length === 0) { 
        if (noDataMsg) noDataMsg.classList.remove("hidden"); 
    } else {
        if (noDataMsg) noDataMsg.classList.add("hidden");
        dailyData.forEach(r => { 
            let name = r.itemName || r.item_name;
            if (dailyTable) dailyTable.innerHTML += `<tr><td>${(r.timestamp || "").split(" ")[1] || ""}</td><td>${name}</td><td>${r.category}</td></tr>`; 
        });
    }
    
    const dailyLabel = document.getElementById("daily-label");
    if (dailyLabel) dailyLabel.innerText = `(for ${selectedDate})`;
    
    generateGroupedTable("monthly-table", allHistoryData.filter(r => (r.timestamp || "").startsWith(selectedMonth)), selectedMonth);
    generateGroupedTable("yearly-table", allHistoryData.filter(r => (r.timestamp || "").startsWith(selectedYear)), selectedYear);
}

function generateGroupedTable(elementId, dataArray, periodLabel) {
    const tbody = document.getElementById(elementId);
    if (!tbody) return;
    
    tbody.innerHTML = "";
    if (dataArray.length === 0) { tbody.innerHTML = "<tr><td colspan='4' class='text-center'>No data</td></tr>"; return; }
    let counts = {};
    dataArray.forEach(r => { 
        let name = r.itemName || r.item_name;
        counts[name] = (counts[name] || 0) + 1; 
    });
    let total = dataArray.length;
    for (let device in counts) {
        let pct = ((counts[device] / total) * 100).toFixed(1) + "%";
        tbody.innerHTML += `<tr><td class="fw-bold">${periodLabel}</td><td>${device}</td><td>${counts[device]}</td><td>${pct}</td></tr>`;
    }
}

// Start everything up!
init();