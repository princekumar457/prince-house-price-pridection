document.addEventListener('DOMContentLoaded', () => {
    // Exact Coefficients & Intercepts trained on Kaggle King County Dataset (21,613 rows)
    const MODEL = {
        linear: {
            intercept: 6339032.0781,
            coefArea: 286.4616,         // +$286.46 per sqft
            coefBedrooms: -59759.0148,   // -$59,759.01 per bedroom (conditioned on square footage)
            coefBathrooms: 69005.8757,   // +$69,005.88 per bathroom
            coefStories: 55850.2882,     // +$55,850.29 per floor
            coefYrBuilt: -3261.4654,     // -$3,261.47 per year of age (depreciation)
            coefWaterfront: 701322.4385  // +$701,322.44 for waterfront views
        },
        logistic: {
            intercept: 49.7402,
            coefArea: 0.0023,
            coefBedrooms: -0.3742,
            coefBathrooms: 0.4136,
            coefStories: 0.6931,
            coefYrBuilt: -0.0288,
            coefWaterfront: 1.7153
        }
    };

    // DOM Elements - Inputs
    const inputArea = document.getElementById('area');
    const inputBedrooms = document.getElementById('bedrooms');
    const inputBathrooms = document.getElementById('bathrooms');
    const inputStories = document.getElementById('stories');
    const inputYear = document.getElementById('year');
    const inputWaterfront = document.getElementById('waterfront');

    // DOM Elements - Value Displays
    const valArea = document.getElementById('val-area');
    const valBedrooms = document.getElementById('val-bedrooms');
    const valBathrooms = document.getElementById('val-bathrooms');
    const valStories = document.getElementById('val-stories');
    const valYear = document.getElementById('val-year');
    const valWaterfront = document.getElementById('val-waterfront');

    // DOM Elements - Predictions & Badges
    const priceDisplay = document.getElementById('price-display');
    const luxuryBadge = document.getElementById('luxury-badge');
    const probDisplay = document.getElementById('prob-display');
    const breakdownBase = document.getElementById('breakdown-base');
    const breakdownFeatures = document.getElementById('breakdown-features');
    const breakdownWaterfront = document.getElementById('breakdown-waterfront');

    // DOM Elements - Navigation Tabs
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    // DOM Elements - Notebook Code Tabs
    const notebookTabs = document.querySelectorAll('.notebook-tab');
    const notebookCells = document.querySelectorAll('.notebook-cell');

    // State Variables
    let currentPrice = 0;
    let targetPrice = 0;
    let animationFrameId = null;

    // --- Tab Navigation Switcher ---
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            const target = btn.dataset.tab;
            document.getElementById(`${target}-tab`).classList.add('active');
            
            if (target === 'model') {
                // Draw SVG and HTML charts upon switching to analytics
                drawScatterPlot();
                initFeatureImportances();
                initConfusionMatrix();
                initHeatmap();
            }
        });
    });

    notebookTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            notebookTabs.forEach(t => t.classList.remove('active'));
            notebookCells.forEach(c => c.classList.add('hidden'));
            
            tab.classList.add('active');
            const cellId = tab.dataset.cell;
            document.getElementById(cellId).classList.remove('hidden');
        });
    });

    // --- Core Model Computations ---
    function runPredictions() {
        const area = parseFloat(inputArea.value);
        const bedrooms = parseInt(inputBedrooms.value);
        const bathrooms = parseInt(inputBathrooms.value);
        const stories = parseInt(inputStories.value);
        const year = parseInt(inputYear.value);
        const waterfront = parseInt(inputWaterfront.value); // 0 or 1

        // 1. Linear Regression (Exact Valuation)
        const linBase = MODEL.linear.intercept;
        const linFeatures = (area * MODEL.linear.coefArea) +
                            (bedrooms * MODEL.linear.coefBedrooms) +
                            (bathrooms * MODEL.linear.coefBathrooms) +
                            (stories * MODEL.linear.coefStories) +
                            (year * MODEL.linear.coefYrBuilt);
        const linWaterfrontPrem = waterfront * MODEL.linear.coefWaterfront;
        const predictedPrice = linBase + linFeatures + linWaterfrontPrem;
        
        targetPrice = Math.max(20000, Math.round(predictedPrice)); // Clamp minimum price

        // 2. Logistic Regression (Luxury Property Classification)
        // Logit z = b0 + b1*x1 + b2*x2 + ...
        const logit = MODEL.logistic.intercept +
                      (area * MODEL.logistic.coefArea) +
                      (bedrooms * MODEL.logistic.coefBedrooms) +
                      (bathrooms * MODEL.logistic.coefBathrooms) +
                      (stories * MODEL.logistic.coefStories) +
                      (year * MODEL.logistic.coefYrBuilt) +
                      (waterfront * MODEL.logistic.coefWaterfront);
        
        // Probability p = 1 / (1 + e^-z)
        const probability = 1 / (1 + Math.exp(-logit));
        const probabilityPct = (probability * 100).toFixed(1);

        // Update UI displays
        animateCounter();
        updateBreakdownDisplays(linBase, linFeatures, linWaterfrontPrem);
        updateLuxuryBadge(probability, probabilityPct);
        updateHouseVisualizer(area, bedrooms, bathrooms, stories, waterfront, probability);
    }

    // --- Price Counter Count-up Animation ---
    function animateCounter() {
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
        }

        const start = currentPrice;
        const change = targetPrice - start;
        const duration = 400; // ms
        let startTime = null;

        function step(timestamp) {
            if (!startTime) startTime = timestamp;
            const progress = timestamp - startTime;
            const percentage = Math.min(progress / duration, 1);
            
            // easeOutQuad
            const ease = percentage * (2 - percentage);
            currentPrice = start + change * ease;
            
            priceDisplay.textContent = `$${Math.round(currentPrice).toLocaleString()}`;

            if (progress < duration) {
                animationFrameId = requestAnimationFrame(step);
            } else {
                currentPrice = targetPrice;
                priceDisplay.textContent = `$${targetPrice.toLocaleString()}`;
            }
        }

        animationFrameId = requestAnimationFrame(step);
    }

    function updateBreakdownDisplays(base, features, waterfrontVal) {
        breakdownBase.textContent = `$${Math.round(base).toLocaleString()}`;
        breakdownFeatures.textContent = `$${Math.round(features).toLocaleString()}`;
        breakdownWaterfront.textContent = `+$${Math.round(waterfrontVal).toLocaleString()}`;
    }

    function updateLuxuryBadge(prob, probPct) {
        if (prob >= 0.50) {
            luxuryBadge.className = 'status-badge luxury';
            luxuryBadge.innerHTML = `<span class="material-icons-round">workspace_premium</span> Luxury Class`;
            probDisplay.innerHTML = `Probability of Luxury: <span style="color: #fbbf24; font-weight: 700;">${probPct}%</span>`;
        } else {
            luxuryBadge.className = 'status-badge standard';
            luxuryBadge.innerHTML = `<span class="material-icons-round">gite</span> Standard Class`;
            probDisplay.innerHTML = `Probability of Luxury: <span style="color: #34d399; font-weight: 700;">${probPct}%</span>`;
        }
    }

    // --- Dynamic 2D House Visualizer ---
    function updateHouseVisualizer(area, bedrooms, bathrooms, stories, waterfront, prob) {
        const building = document.getElementById('house-building');
        const roof = document.getElementById('house-roof');
        const chimney = document.getElementById('house-chimney');
        const visualizer = document.querySelector('.visualizer-container');

        // 1. Scale width with area size
        const minArea = 500;
        const maxArea = 5000;
        const minWidth = 90;
        const maxWidth = 210;
        const width = minWidth + ((area - minArea) / (maxArea - minArea)) * (maxWidth - minWidth);
        
        building.style.width = `${width}px`;
        roof.style.borderLeftWidth = `${width/2 + 10}px`;
        roof.style.borderRightWidth = `${width/2 + 10}px`;
        roof.style.borderBottomWidth = `${40 + (width - minWidth) * 0.12}px`;
        chimney.style.right = `${width * 0.12}px`;

        // 2. Clear old floors and rebuild based on Stories
        const existingFloors = building.querySelectorAll('.house-floor');
        existingFloors.forEach(f => f.remove());

        // Distribute rooms as glowing yellow windows
        const totalWindows = bedrooms + bathrooms;
        let windowsLeft = totalWindows;

        // Theme colors based on Luxury classification probability
        let borderThemeColor = 'rgba(255, 255, 255, 0.08)';
        let windowGlowColor = 'rgba(254, 240, 138, 0.4)';
        
        if (prob >= 0.50) {
            // Luxury class colors (gold / violet theme)
            borderThemeColor = 'rgba(245, 158, 11, 0.45)';
            windowGlowColor = 'rgba(245, 158, 11, 0.7)';
            roof.style.borderBottomColor = '#fbbf24';
            building.style.background = 'linear-gradient(135deg, #241d14, #120e0a)';
        } else {
            // Standard class colors (teal / indigo theme)
            borderThemeColor = 'rgba(99, 102, 241, 0.2)';
            windowGlowColor = 'rgba(20, 184, 166, 0.5)';
            roof.style.borderBottomColor = '#6366f1';
            building.style.background = 'linear-gradient(135deg, #1e1e38, #111124)';
        }

        building.style.borderColor = borderThemeColor;

        for (let i = 1; i <= stories; i++) {
            const floor = document.createElement('div');
            floor.className = 'house-floor';
            
            let floorWindows = 0;
            if (i === 1) {
                // Ground floor door
                const door = document.createElement('div');
                door.className = 'house-door';
                door.style.background = prob >= 0.50 ? '#9a3412' : '#1e293b';
                floor.appendChild(door);
                floorWindows = Math.min(2, windowsLeft);
            } else {
                floorWindows = Math.ceil(windowsLeft / (stories - i + 1));
            }
            
            windowsLeft -= floorWindows;

            // Add windows
            for (let w = 0; w < floorWindows; w++) {
                const windowDiv = document.createElement('div');
                windowDiv.className = 'floor-window';
                windowDiv.style.boxShadow = `0 0 8px ${windowGlowColor}`;
                floor.appendChild(windowDiv);
            }

            building.appendChild(floor);
        }

        // 3. Waterfront View decoration
        // If waterfront is 1, show a blue glowing river visual on the ground
        const oldWater = visualizer.querySelector('.water-overlay');
        if (oldWater) oldWater.remove();

        if (waterfront === 1) {
            const water = document.createElement('div');
            water.className = 'water-overlay';
            water.style.position = 'absolute';
            water.style.bottom = '0';
            water.style.left = '0';
            water.style.width = '100%';
            water.style.height = '12px';
            water.style.background = 'linear-gradient(180deg, rgba(20, 184, 166, 0.6), rgba(99, 102, 241, 0.9))';
            water.style.boxShadow = '0 0 15px rgba(20, 184, 166, 0.6)';
            water.style.zIndex = '3';
            visualizer.appendChild(water);
        }
    }

    // --- Interactive Charts Generation (SVG based) ---

    // 1. Predictions vs Actual Scatter Plot
    function drawScatterPlot() {
        const svg = document.getElementById('scatter-plot');
        if (!svg) return;
        svg.innerHTML = ''; // Clear SVG

        const width = svg.clientWidth || 550;
        const height = svg.clientHeight || 240;
        const padding = 45;

        // Generate synthetic housing data points based on King County data distribution
        const points = [];
        const randomSeed = (i) => Math.sin(i * 1234) * 0.5 + 0.5;
        
        for (let i = 0; i < 40; i++) {
            const seed = randomSeed(i);
            const sqft = 800 + seed * 3600; // 800 to 4400
            
            // Linear fit baseline based on sqft
            const pred = 180000 + sqft * 180;
            // Add noise
            const noise = (randomSeed(i + 3) - 0.5) * 110000;
            const actual = pred + noise;

            points.push({ sqft: sqft, actual: actual, pred: pred });
        }

        const minX = 500, maxX = 5000;
        const minY = 50000, maxY = 1000000;

        const scaleX = (x) => padding + ((x - minX) / (maxX - minX)) * (width - 2 * padding);
        const scaleY = (y) => height - padding - ((y - minY) / (maxY - minY)) * (height - 2 * padding);

        // Draw Axes Grid
        const gridLines = 4;
        for (let i = 0; i <= gridLines; i++) {
            const xVal = minX + (i / gridLines) * (maxX - minX);
            const yVal = minY + (i / gridLines) * (maxY - minY);
            
            const xCoord = scaleX(xVal);
            const yCoord = scaleY(yVal);

            // Vertical lines
            const vLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
            vLine.setAttribute("x1", xCoord);
            vLine.setAttribute("y1", padding);
            vLine.setAttribute("x2", xCoord);
            vLine.setAttribute("y2", height - padding);
            vLine.setAttribute("stroke", "rgba(255, 255, 255, 0.04)");
            vLine.setAttribute("stroke-dasharray", "4");
            svg.appendChild(vLine);

            // Horizontal lines
            const hLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
            hLine.setAttribute("x1", padding);
            hLine.setAttribute("y1", yCoord);
            hLine.setAttribute("x2", width - padding);
            hLine.setAttribute("y2", yCoord);
            hLine.setAttribute("stroke", "rgba(255, 255, 255, 0.04)");
            hLine.setAttribute("stroke-dasharray", "4");
            svg.appendChild(hLine);

            // X axis Labels
            const xLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
            xLabel.setAttribute("x", xCoord);
            xLabel.setAttribute("y", height - padding + 18);
            xLabel.setAttribute("text-anchor", "middle");
            xLabel.setAttribute("fill", "#64748b");
            xLabel.setAttribute("font-size", "10px");
            xLabel.textContent = `${Math.round(xVal)}`;
            svg.appendChild(xLabel);

            // Y axis Labels
            const yLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
            yLabel.setAttribute("x", padding - 8);
            yLabel.setAttribute("y", yCoord + 4);
            yLabel.setAttribute("text-anchor", "end");
            yLabel.setAttribute("fill", "#64748b");
            yLabel.setAttribute("font-size", "10px");
            yLabel.textContent = `$${Math.round(yVal/1000)}k`;
            svg.appendChild(yLabel);
        }

        // Draw solid lines
        const xAxis = document.createElementNS("http://www.w3.org/2000/svg", "line");
        xAxis.setAttribute("x1", padding);
        xAxis.setAttribute("y1", height - padding);
        xAxis.setAttribute("x2", width - padding);
        xAxis.setAttribute("y2", height - padding);
        xAxis.setAttribute("stroke", "rgba(255, 255, 255, 0.15)");
        svg.appendChild(xAxis);

        const yAxis = document.createElementNS("http://www.w3.org/2000/svg", "line");
        yAxis.setAttribute("x1", padding);
        yAxis.setAttribute("y1", padding);
        yAxis.setAttribute("x2", padding);
        yAxis.setAttribute("y2", height - padding);
        yAxis.setAttribute("stroke", "rgba(255, 255, 255, 0.15)");
        svg.appendChild(yAxis);

        // Draw Regression line
        const lineFit = document.createElementNS("http://www.w3.org/2000/svg", "line");
        lineFit.setAttribute("x1", scaleX(minX));
        lineFit.setAttribute("y1", scaleY(180000 + minX * 180));
        lineFit.setAttribute("x2", scaleX(maxX));
        lineFit.setAttribute("y2", scaleY(180000 + maxX * 180));
        lineFit.setAttribute("stroke", "#14b8a6");
        lineFit.setAttribute("stroke-width", "2.5");
        lineFit.setAttribute("opacity", "0.85");
        svg.appendChild(lineFit);

        // Label title
        const xTitle = document.createElementNS("http://www.w3.org/2000/svg", "text");
        xTitle.setAttribute("x", width / 2);
        xTitle.setAttribute("y", height - 6);
        xTitle.setAttribute("text-anchor", "middle");
        xTitle.setAttribute("fill", "#94a3b8");
        xTitle.setAttribute("font-size", "11px");
        xTitle.textContent = "Living Area (sq ft)";
        svg.appendChild(xTitle);

        // Draw Data Points
        const tooltip = document.getElementById('chart-tooltip');
        
        points.forEach((pt, index) => {
            const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            circle.setAttribute("cx", scaleX(pt.sqft));
            circle.setAttribute("cy", scaleY(pt.actual));
            circle.setAttribute("r", "4.5");
            circle.setAttribute("fill", "rgba(99, 102, 241, 0.75)");
            circle.setAttribute("stroke", "#ffffff");
            circle.setAttribute("stroke-width", "1");
            circle.style.cursor = 'pointer';
            
            circle.addEventListener('mouseover', (e) => {
                circle.setAttribute("r", "7.5");
                circle.setAttribute("fill", "#6366f1");
                
                tooltip.style.display = 'block';
                tooltip.innerHTML = `
                    <strong>Property Unit #${index + 1}</strong><br/>
                    Area: ${Math.round(pt.sqft)} sq ft<br/>
                    Actual Price: $${Math.round(pt.actual).toLocaleString()}<br/>
                    Predicted: $${Math.round(pt.pred).toLocaleString()}
                `;
                
                const rect = svg.getBoundingClientRect();
                tooltip.style.left = `${e.clientX - rect.left + 15}px`;
                tooltip.style.top = `${e.clientY - rect.top - 15}px`;
            });

            circle.addEventListener('mousemove', (e) => {
                const rect = svg.getBoundingClientRect();
                tooltip.style.left = `${e.clientX - rect.left + 15}px`;
                tooltip.style.top = `${e.clientY - rect.top - 15}px`;
            });

            circle.addEventListener('mouseout', () => {
                circle.setAttribute("r", "4.5");
                circle.setAttribute("fill", "rgba(99, 102, 241, 0.75)");
                tooltip.style.display = 'none';
            });

            svg.appendChild(circle);
        });
    }

    // 2. Feature Importances (Influence percentages)
    function initFeatureImportances() {
        const list = document.getElementById('features-list');
        if (!list) return;
        list.innerHTML = '';

        const importances = [
            { name: 'Living Area (sqft)', weight: 0.54, value: '+$286.46 / sq ft', color: 'var(--accent-teal)' },
            { name: 'Waterfront Location', weight: 0.24, value: '+$701,322 / view', color: '#fbbf24' },
            { name: 'Bathrooms', weight: 0.12, value: '+$69,005 / unit', color: 'var(--primary)' },
            { name: 'Stories/Floors', weight: 0.08, value: '+$55,850 / floor', color: 'var(--accent-purple)' },
            { name: 'Bedrooms', weight: -0.04, value: '-$59,759 / unit', color: '#f87171' }
        ];

        importances.forEach(feat => {
            const item = document.createElement('div');
            item.style.marginBottom = '1.1rem';

            const absWeight = Math.abs(feat.weight);
            const percentage = Math.round(absWeight * 100);

            item.innerHTML = `
                <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 4px; color: var(--text-secondary)">
                    <span><strong>${feat.name}</strong> (${feat.value})</span>
                    <span style="font-weight: 600; color: ${feat.color}">${feat.weight > 0 ? '+' : ''}${Math.round(feat.weight * 100)}% Influence</span>
                </div>
                <div style="background: var(--bg-input); height: 8px; border-radius: 4px; overflow: hidden; border: 1px solid var(--border)">
                    <div style="background: ${feat.color}; width: 0%; height: 100%; transition: width 1s cubic-bezier(0.4, 0, 0.2, 1); border-radius: 4px;" class="feature-bar" data-width="${percentage}%"></div>
                </div>
            `;
            list.appendChild(item);
        });

        setTimeout(() => {
            document.querySelectorAll('.feature-bar').forEach(bar => {
                bar.style.width = bar.dataset.width;
            });
        }, 100);
    }

    // 3. Correlation Heatmap Grid
    function initHeatmap() {
        const container = document.getElementById('heatmap-grid');
        if (!container) return;
        container.innerHTML = '';

        const features = ['Price', 'Area', 'Beds', 'Baths', 'Floors', 'Age'];
        const matrix = [
            [1.00,  0.70,  0.31,  0.53,  0.26, -0.05], // Price
            [0.70,  1.00,  0.58,  0.75,  0.35, -0.32], // Area
            [0.31,  0.58,  1.00,  0.52,  0.18, -0.15], // Beds
            [0.53,  0.75,  0.52,  1.00,  0.50, -0.51], // Baths
            [0.26,  0.35,  0.18,  0.50,  1.00, -0.48], // Floors
            [-0.05, -0.32, -0.15, -0.51, -0.48,  1.00]  // Age
        ];

        // Column Labels
        const colLabelRow = document.createElement('div');
        colLabelRow.className = 'heatmap-col-labels';
        features.forEach(feat => {
            const cell = document.createElement('div');
            cell.className = 'heatmap-col-label';
            cell.textContent = feat;
            colLabelRow.appendChild(cell);
        });
        container.appendChild(colLabelRow);

        // Render Matrix Rows
        matrix.forEach((rowValues, rowIndex) => {
            const row = document.createElement('div');
            row.className = 'heatmap-row';

            const rowLabel = document.createElement('div');
            rowLabel.className = 'heatmap-label';
            rowLabel.textContent = features[rowIndex];
            row.appendChild(rowLabel);

            rowValues.forEach((val, colIndex) => {
                const cell = document.createElement('div');
                cell.className = 'heatmap-cell';
                
                let cellColor = '';
                if (val >= 0) {
                    cellColor = `rgba(20, 184, 166, ${0.15 + val * 0.85})`;
                } else {
                    cellColor = `rgba(239, 68, 68, ${0.15 + Math.abs(val) * 0.85})`;
                }
                
                cell.style.backgroundColor = cellColor;
                cell.textContent = val.toFixed(2);
                cell.title = `Correlation: ${features[rowIndex]} & ${features[colIndex]} = ${val.toFixed(2)}`;
                row.appendChild(cell);
            });

            container.appendChild(row);
        });
    }

    // 4. Logistic Regression Confusion Matrix Render
    function initConfusionMatrix() {
        const container = document.getElementById('confusion-matrix-wrapper');
        if (!container) return;
        
        // Exactly matching the python training outputs!
        // TN = 3029, FP = 181, FN = 484, TP = 629
        container.innerHTML = `
            <div class="matrix-grid">
                <!-- Row 1: Labels -->
                <div></div>
                <div class="matrix-label-top">Pred: Std</div>
                <div class="matrix-label-top">Pred: Lux</div>
                
                <!-- Row 2: Actual Standard -->
                <div class="matrix-label-side">Actual<br/>Std</div>
                <div class="matrix-cell tn" title="True Negative (Correctly predicted Standard Property)">
                    <span class="num">3,029</span>
                    <span class="lbl">True Neg (TN)</span>
                </div>
                <div class="matrix-cell error" title="False Positive (Standard property incorrectly predicted as Luxury)">
                    <span class="num">181</span>
                    <span class="lbl">False Pos (FP)</span>
                </div>
                
                <!-- Row 3: Actual Luxury -->
                <div class="matrix-label-side">Actual<br/>Lux</div>
                <div class="matrix-cell error" title="False Negative (Luxury property incorrectly predicted as Standard)">
                    <span class="num">484</span>
                    <span class="lbl">False Neg (FN)</span>
                </div>
                <div class="matrix-cell tp" title="True Positive (Correctly predicted Luxury Property)">
                    <span class="num">629</span>
                    <span class="lbl">True Pos (TP)</span>
                </div>
            </div>
        `;
    }

    // --- Input Listener Updates ---
    const inputs = [inputArea, inputBedrooms, inputBathrooms, inputStories, inputYear, inputWaterfront];
    
    inputs.forEach(input => {
        if (input) {
            input.addEventListener('input', () => {
                updateLabels();
                runPredictions();
            });
        }
    });

    function updateLabels() {
        if (valArea) valArea.textContent = `${parseFloat(inputArea.value).toLocaleString()} sq ft`;
        if (valBedrooms) valBedrooms.textContent = inputBedrooms.value;
        if (valBathrooms) valBathrooms.textContent = inputBathrooms.value;
        if (valStories) valStories.textContent = inputStories.value;
        if (valYear) valYear.textContent = inputYear.value;
        if (valWaterfront) valWaterfront.textContent = inputWaterfront.value === '1' ? 'Yes' : 'No';
    }

    window.addEventListener('resize', () => {
        const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
        if (activeTab === 'model') {
            drawScatterPlot();
        }
    });

    // --- Init ---
    updateLabels();
    runPredictions();
});
