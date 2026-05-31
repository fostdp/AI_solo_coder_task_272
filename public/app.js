class App {
    constructor() {
        this.ga = null;
        this.cities = [];
        this.knapsackItems = [];
        this.knapsackCapacity = 100;
        this.pathData = { start: { x: 0, y: 0 }, end: { x: 19, y: 19 }, obstacles: [], gridSize: 20, pathLength: 25 };
        this.compareResults = [];
        this.currentResult = null;
        this.isPaused = false;

        this.canvases = {
            solution: document.getElementById('solutionCanvas'),
            fitness: document.getElementById('fitnessCanvas'),
            pareto: document.getElementById('paretoCanvas'),
            compare: document.getElementById('compareCanvas')
        };

        this.ctxs = {
            solution: this.canvases.solution.getContext('2d'),
            fitness: this.canvases.fitness.getContext('2d'),
            pareto: this.canvases.pareto.getContext('2d'),
            compare: this.canvases.compare.getContext('2d')
        };

        this.initEventListeners();
        this.generateInitialCities();
        this.loadHistory();
        this.updateParamTuning();
    }

    initEventListeners() {
        document.getElementById('problemType').addEventListener('change', (e) => {
            this.toggleProblemSettings(e.target.value);
            this.updateProblemPresets(e.target.value);
        });

        document.getElementById('problemPreset').addEventListener('change', (e) => {
            this.loadProblemPreset(e.target.value);
        });

        document.getElementById('cityCount').addEventListener('input', (e) => {
            document.getElementById('cityCountValue').textContent = e.target.value;
            this.generateInitialCities();
        });

        document.getElementById('generateCities').addEventListener('click', () => {
            this.generateInitialCities();
        });

        document.getElementById('itemCount').addEventListener('input', (e) => {
            document.getElementById('itemCountValue').textContent = e.target.value;
        });

        document.getElementById('capacity').addEventListener('input', (e) => {
            document.getElementById('capacityValue').textContent = e.target.value;
            this.knapsackCapacity = parseInt(e.target.value);
        });

        document.getElementById('generateItems').addEventListener('click', () => {
            this.generateKnapsackItems();
        });

        document.getElementById('gridSize').addEventListener('input', (e) => {
            document.getElementById('gridSizeValue').textContent = e.target.value;
            this.pathData.gridSize = parseInt(e.target.value);
        });

        document.getElementById('pathLength').addEventListener('input', (e) => {
            document.getElementById('pathLengthValue').textContent = e.target.value;
            this.pathData.pathLength = parseInt(e.target.value);
        });

        document.getElementById('obstacleCount').addEventListener('input', (e) => {
            document.getElementById('obstacleCountValue').textContent = e.target.value;
        });

        document.getElementById('generateObstacles').addEventListener('click', () => {
            this.generateObstacles();
        });

        document.getElementById('functionType').addEventListener('change', () => {
            this.drawFunctionContour();
        });

        document.getElementById('dimensions').addEventListener('input', (e) => {
            document.getElementById('dimensionsValue').textContent = e.target.value;
        });

        document.getElementById('multiObjective').addEventListener('change', (e) => {
            const isMO = e.target.checked;
            document.getElementById('multiObjectiveStats').style.display = isMO ? 'block' : 'none';
        });

        document.querySelectorAll('.param-preset').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.applyParamPreset(e.target.dataset.preset);
                document.querySelectorAll('.param-preset').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        document.getElementById('populationSize').addEventListener('input', (e) => {
            document.getElementById('populationSizeValue').textContent = e.target.value;
            this.updateParamTuning();
        });

        document.getElementById('mutationRate').addEventListener('input', (e) => {
            document.getElementById('mutationRateValue').textContent = e.target.value;
            this.updateParamTuning();
        });

        document.getElementById('crossoverRate').addEventListener('input', (e) => {
            document.getElementById('crossoverRateValue').textContent = e.target.value;
            this.updateParamTuning();
        });

        document.getElementById('generations').addEventListener('input', (e) => {
            document.getElementById('generationsValue').textContent = e.target.value;
        });

        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        document.getElementById('startBtn').addEventListener('click', () => {
            this.startEvolution();
        });

        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.togglePause();
        });

        document.getElementById('resetBtn').addEventListener('click', () => {
            this.reset();
        });

        document.getElementById('saveBtn').addEventListener('click', () => {
            this.saveResult();
        });

        document.getElementById('exportJsonBtn').addEventListener('click', () => {
            this.exportJSON();
        });

        document.getElementById('exportCsvBtn').addEventListener('click', () => {
            this.exportCSV();
        });

        document.getElementById('addToCompareBtn').addEventListener('click', () => {
            this.addToCompare();
        });

        document.getElementById('clearCompareBtn').addEventListener('click', () => {
            this.clearCompare();
        });
    }

    toggleProblemSettings(type) {
        document.getElementById('tspSettings').style.display = type === 'tsp' ? 'block' : 'none';
        document.getElementById('knapsackSettings').style.display = type === 'knapsack' ? 'block' : 'none';
        document.getElementById('pathSettings').style.display = type === 'pathPlanning' ? 'block' : 'none';
        document.getElementById('functionSettings').style.display = type === 'function' ? 'block' : 'none';

        document.querySelectorAll('.tsp-stat').forEach(el => el.style.display = type === 'tsp' ? 'flex' : 'none');
        document.querySelectorAll('.knapsack-stat').forEach(el => el.style.display = type === 'knapsack' ? 'flex' : 'none');
        document.querySelectorAll('.path-stat').forEach(el => el.style.display = type === 'pathPlanning' ? 'flex' : 'none');

        if (type === 'function') {
            this.drawFunctionContour();
        } else if (type === 'pathPlanning') {
            this.drawPathGrid();
        } else if (type === 'knapsack') {
            this.generateKnapsackItems();
        }
    }

    updateProblemPresets(type) {
        const presetSelect = document.getElementById('problemPreset');
        presetSelect.innerHTML = '<option value="custom">自定义</option>';

        let presets = [];
        if (type === 'tsp') {
            presets = [
                { value: 'eil51', name: 'EIL51 基准问题' },
                { value: 'berlin52', name: 'Berlin52 基准问题' }
            ];
        } else if (type === 'knapsack') {
            presets = [
                { value: 'small', name: '小型背包问题' },
                { value: 'medium', name: '中型背包问题' },
                { value: 'large', name: '大型背包问题' }
            ];
        } else if (type === 'pathPlanning') {
            presets = [
                { value: 'simple', name: '简单路径' },
                { value: 'maze', name: '迷宫路径' },
                { value: 'complex', name: '复杂路径' }
            ];
        }

        presets.forEach(p => {
            const option = document.createElement('option');
            option.value = p.value;
            option.textContent = p.name;
            presetSelect.appendChild(option);
        });
    }

    loadProblemPreset(preset) {
        if (preset === 'custom') return;

        const type = document.getElementById('problemType').value;

        if (type === 'knapsack') {
            const problems = ProblemLibrary.getKnapsackProblems();
            const problem = problems[preset];
            if (problem) {
                this.knapsackItems = problem.items;
                this.knapsackCapacity = problem.capacity;
                document.getElementById('capacity').value = problem.capacity;
                document.getElementById('capacityValue').textContent = problem.capacity;
                document.getElementById('itemCount').value = problem.items.length;
                document.getElementById('itemCountValue').textContent = problem.items.length;
                this.updateItemList();
            }
        } else if (type === 'pathPlanning') {
            const problems = ProblemLibrary.getPathProblems();
            const problem = problems[preset];
            if (problem) {
                this.pathData = { ...problem };
                document.getElementById('gridSize').value = problem.gridSize;
                document.getElementById('gridSizeValue').textContent = problem.gridSize;
                document.getElementById('pathLength').value = problem.pathLength;
                document.getElementById('pathLengthValue').textContent = problem.pathLength;
                document.getElementById('obstacleCount').value = problem.obstacles.length;
                document.getElementById('obstacleCountValue').textContent = problem.obstacles.length;
                this.drawPathGrid();
            }
        } else if (type === 'tsp' && preset === 'eil51') {
            document.getElementById('cityCount').value = 51;
            document.getElementById('cityCountValue').textContent = 51;
            this.generateInitialCities();
        } else if (type === 'tsp' && preset === 'berlin52') {
            document.getElementById('cityCount').value = 52;
            document.getElementById('cityCountValue').textContent = 52;
            this.generateInitialCities();
        }
    }

    generateInitialCities() {
        const count = parseInt(document.getElementById('cityCount').value);
        this.cities = TSPSolver.generateCities(count, this.canvases.solution.width - 60, this.canvases.solution.height - 60);
        this.drawCities();
    }

    generateKnapsackItems() {
        const count = parseInt(document.getElementById('itemCount').value);
        this.knapsackItems = [];
        for (let i = 0; i < count; i++) {
            this.knapsackItems.push({
                weight: Math.floor(Math.random() * 20) + 5,
                value: Math.floor(Math.random() * 100) + 20
            });
        }
        this.updateItemList();
    }

    updateItemList() {
        const list = document.getElementById('itemList');
        list.innerHTML = this.knapsackItems.map((item, i) => `
            <div class="item-row">
                <span>物品${i + 1}</span>
                <span>重量: ${item.weight}</span>
                <span>价值: ${item.value}</span>
            </div>
        `).join('');
    }

    generateObstacles() {
        const count = parseInt(document.getElementById('obstacleCount').value);
        this.pathData.obstacles = [];
        const gridSize = this.pathData.gridSize;
        for (let i = 0; i < count; i++) {
            this.pathData.obstacles.push({
                x: Math.floor(Math.random() * (gridSize - 4)) + 2,
                y: Math.floor(Math.random() * (gridSize - 4)) + 2,
                width: Math.floor(Math.random() * 3) + 1,
                height: Math.floor(Math.random() * 3) + 1
            });
        }
        this.drawPathGrid();
    }

    applyParamPreset(preset) {
        const presets = {
            default: { population: 50, mutation: 0.01, crossover: 0.8 },
            fast: { population: 100, mutation: 0.005, crossover: 0.9 },
            diversity: { population: 200, mutation: 0.05, crossover: 0.6 },
            balanced: { population: 100, mutation: 0.02, crossover: 0.75 }
        };

        const p = presets[preset];
        document.getElementById('populationSize').value = p.population;
        document.getElementById('populationSizeValue').textContent = p.population;
        document.getElementById('mutationRate').value = p.mutation;
        document.getElementById('mutationRateValue').textContent = p.mutation;
        document.getElementById('crossoverRate').value = p.crossover;
        document.getElementById('crossoverRateValue').textContent = p.crossover;
        this.updateParamTuning();
    }

    updateParamTuning() {
        const populationSize = parseInt(document.getElementById('populationSize').value);
        const mutationRate = parseFloat(document.getElementById('mutationRate').value);
        const crossoverRate = parseFloat(document.getElementById('crossoverRate').value);

        const convergenceSpeed = Math.min(100, (populationSize / 500 * 50) + (crossoverRate * 30) + (mutationRate * 100));
        const diversity = Math.min(100, (populationSize / 500 * 60) + (mutationRate * 200));
        const exploration = (mutationRate * 300 + (1 - crossoverRate) * 50 + populationSize / 500 * 20) / 2;

        document.getElementById('convergenceSpeed').style.width = `${convergenceSpeed}%`;
        document.getElementById('diversity').style.width = `${diversity}%`;
        document.getElementById('exploration').style.width = `${Math.min(100, exploration)}%`;

        let recommendation = '';
        if (convergenceSpeed > 70 && diversity < 40) {
            recommendation = '⚠️ 当前配置收敛速度快但可能过早收敛于局部最优。建议提高变异率或种群大小。';
        } else if (diversity > 70 && convergenceSpeed < 40) {
            recommendation = '⚠️ 当前配置种群多样性高但收敛较慢。建议提高交叉率或降低变异率。';
        } else if (exploration > 70) {
            recommendation = '🔍 当前配置偏向探索，适合复杂多峰问题。';
        } else if (exploration < 30) {
            recommendation = '🎯 当前配置偏向开发，适合单峰简单问题。';
        } else {
            recommendation = '✅ 当前参数配置平衡，适合大多数优化问题。';
        }
        document.getElementById('paramRecommendation').textContent = recommendation;
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        document.querySelector(`.tab-btn[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');

        if (tabName === 'compare') {
            this.drawCompareGraph();
        }
    }

    drawCities(route = null) {
        const ctx = this.ctxs.solution;
        const canvas = this.canvases.solution;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (route && route.length > 0) {
            ctx.strokeStyle = '#667eea';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < route.length; i++) {
                const city = this.cities[route[i]];
                const x = city.x + 30;
                const y = city.y + 30;
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.lineTo(this.cities[route[0]].x + 30, this.cities[route[0]].y + 30);
            ctx.stroke();
        }

        this.cities.forEach((city, index) => {
            ctx.fillStyle = '#764ba2';
            ctx.beginPath();
            ctx.arc(city.x + 30, city.y + 30, 8, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = 'white';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(index, city.x + 30, city.y + 30);
        });
    }

    drawKnapsack(selected = null) {
        const ctx = this.ctxs.solution;
        const canvas = this.canvases.solution;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const barWidth = 40;
        const maxBarHeight = canvas.height - 150;
        const maxValue = Math.max(...this.knapsackItems.map(i => i.value));
        const maxWeight = Math.max(...this.knapsackItems.map(i => i.weight));

        ctx.fillStyle = '#333';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('背包问题 - 物品价值与重量', canvas.width / 2, 30);

        let totalWeight = 0;
        let totalValue = 0;
        let selectedCount = 0;

        this.knapsackItems.forEach((item, i) => {
            const x = 50 + i * (barWidth + 10);
            if (x + barWidth > canvas.width - 50) return;

            const isSelected = selected && selected[i] === 1;
            const valueHeight = (item.value / maxValue) * maxBarHeight * 0.6;
            const weightHeight = (item.weight / maxWeight) * maxBarHeight * 0.3;

            ctx.fillStyle = isSelected ? '#28a745' : '#667eea';
            ctx.fillRect(x, canvas.height - 80 - valueHeight, barWidth / 2, valueHeight);
            
            ctx.fillStyle = isSelected ? '#218838' : '#764ba2';
            ctx.fillRect(x + barWidth / 2, canvas.height - 80 - weightHeight, barWidth / 2, weightHeight);

            ctx.fillStyle = '#333';
            ctx.font = '10px Arial';
            ctx.fillText(`W:${item.weight}`, x + barWidth / 2, canvas.height - 65);
            ctx.fillText(`V:${item.value}`, x + barWidth / 2, canvas.height - 50);

            if (isSelected) {
                totalWeight += item.weight;
                totalValue += item.value;
                selectedCount++;
            }
        });

        ctx.fillStyle = '#333';
        ctx.font = 'bold 12px Arial';
        ctx.fillText(`已选: ${selectedCount}/${this.knapsackItems.length} | 总重量: ${totalWeight}/${this.knapsackCapacity} | 总价值: ${totalValue}`, canvas.width / 2, 60);

        ctx.font = '10px Arial';
        ctx.fillStyle = '#667eea';
        ctx.fillRect(canvas.width - 150, 80, 15, 15);
        ctx.fillStyle = '#333';
        ctx.fillText('价值', canvas.width - 130, 92);
        ctx.fillStyle = '#764ba2';
        ctx.fillRect(canvas.width - 150, 100, 15, 15);
        ctx.fillStyle = '#333';
        ctx.fillText('重量', canvas.width - 130, 112);
    }

    drawPathGrid(path = null) {
        const ctx = this.ctxs.solution;
        const canvas = this.canvases.solution;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const gridSize = this.pathData.gridSize;
        const cellSize = Math.min((canvas.width - 60) / gridSize, (canvas.height - 100) / gridSize);
        const offsetX = (canvas.width - gridSize * cellSize) / 2;
        const offsetY = 50;

        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= gridSize; i++) {
            ctx.beginPath();
            ctx.moveTo(offsetX + i * cellSize, offsetY);
            ctx.lineTo(offsetX + i * cellSize, offsetY + gridSize * cellSize);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(offsetX, offsetY + i * cellSize);
            ctx.lineTo(offsetX + gridSize * cellSize, offsetY + i * cellSize);
            ctx.stroke();
        }

        ctx.fillStyle = '#dc3545';
        this.pathData.obstacles.forEach(obs => {
            ctx.fillRect(offsetX + obs.x * cellSize, offsetY + obs.y * cellSize, obs.width * cellSize, obs.height * cellSize);
        });

        ctx.fillStyle = '#28a745';
        ctx.beginPath();
        ctx.arc(offsetX + (this.pathData.start.x + 0.5) * cellSize, offsetY + (this.pathData.start.y + 0.5) * cellSize, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'white';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('S', offsetX + (this.pathData.start.x + 0.5) * cellSize, offsetY + (this.pathData.start.y + 0.5) * cellSize);

        ctx.fillStyle = '#667eea';
        ctx.beginPath();
        ctx.arc(offsetX + (this.pathData.end.x + 0.5) * cellSize, offsetY + (this.pathData.end.y + 0.5) * cellSize, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'white';
        ctx.fillText('E', offsetX + (this.pathData.end.x + 0.5) * cellSize, offsetY + (this.pathData.end.y + 0.5) * cellSize);

        if (path && path.length > 1) {
            ctx.strokeStyle = '#764ba2';
            ctx.lineWidth = 3;
            ctx.beginPath();
            for (let i = 0; i < path.length; i++) {
                const p = path[i];
                const x = offsetX + Math.max(0, Math.min(gridSize - 1, p.x)) * cellSize + cellSize / 2;
                const y = offsetY + Math.max(0, Math.min(gridSize - 1, p.y)) * cellSize + cellSize / 2;
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.stroke();

            path.forEach(p => {
                ctx.fillStyle = '#ffc107';
                ctx.beginPath();
                ctx.arc(offsetX + Math.max(0, Math.min(gridSize - 1, p.x)) * cellSize + cellSize / 2, 
                       offsetY + Math.max(0, Math.min(gridSize - 1, p.y)) * cellSize + cellSize / 2, 4, 0, Math.PI * 2);
                ctx.fill();
            });
        }
    }

    drawFunctionContour(bestIndividual = null) {
        const ctx = this.ctxs.solution;
        const canvas = this.canvases.solution;
        const width = canvas.width;
        const height = canvas.height;
        const functionType = document.getElementById('functionType').value;
        const scale = 6;

        const imageData = ctx.createImageData(width, height);

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const xVal = (x / width) * scale - scale / 2;
                const yVal = (y / height) * scale - scale / 2;

                let value;
                if (functionType === 'sphere') {
                    value = xVal * xVal + yVal * yVal;
                } else if (functionType === 'rastrigin') {
                    value = 20 + (xVal * xVal - 10 * Math.cos(2 * Math.PI * xVal)) + 
                                  (yVal * yVal - 10 * Math.cos(2 * Math.PI * yVal));
                } else {
                    const sum1 = xVal * xVal + yVal * yVal;
                    const sum2 = Math.cos(2 * Math.PI * xVal) + Math.cos(2 * Math.PI * yVal);
                    value = -20 * Math.exp(-0.2 * Math.sqrt(sum1 / 2)) - Math.exp(sum2 / 2) + 20 + Math.E;
                }

                const normalized = Math.min(value / 50, 1);
                const idx = (y * width + x) * 4;
                imageData.data[idx] = Math.floor(102 + normalized * 50);
                imageData.data[idx + 1] = Math.floor(126 - normalized * 50);
                imageData.data[idx + 2] = Math.floor(234 - normalized * 100);
                imageData.data[idx + 3] = 255;
            }
        }
        ctx.putImageData(imageData, 0, 0);

        if (bestIndividual && bestIndividual.length >= 2) {
            const x = (bestIndividual[0] + scale / 2) / scale * width;
            const y = (bestIndividual[1] + scale / 2) / scale * height;

            ctx.fillStyle = '#ff4444';
            ctx.beginPath();
            ctx.arc(x, y, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'white';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('★', x, y);
        }

        ctx.fillStyle = '#333';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        const funcNames = { sphere: 'Sphere函数', rastrigin: 'Rastrigin函数', ackley: 'Ackley函数' };
        ctx.fillText(funcNames[functionType] || '函数优化', width / 2, 25);
    }

    drawFitnessCurve() {
        if (!this.ga || !this.ga.bestHistory || this.ga.bestHistory.length === 0) return;

        const ctx = this.ctxs.fitness;
        const canvas = this.canvases.fitness;
        const width = canvas.width;
        const height = canvas.height;
        const padding = 50;

        ctx.clearRect(0, 0, width, height);

        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 5; i++) {
            const y = padding + (height - 2 * padding) * i / 5;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();
        }

        const allValues = [...this.ga.bestHistory, ...this.ga.fitnessHistory];
        const minVal = Math.min(...allValues) * 0.95;
        const maxVal = Math.max(...allValues) * 1.05;
        const range = maxVal - minVal || 1;

        const drawCurve = (data, color, lineWidth = 2) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = lineWidth;
            ctx.beginPath();

            data.forEach((value, i) => {
                const x = padding + (width - 2 * padding) * i / (data.length - 1 || 1);
                const y = height - padding - (height - 2 * padding) * (value - minVal) / range;

                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            });
            ctx.stroke();
        };

        drawCurve(this.ga.fitnessHistory, '#764ba2', 2);
        drawCurve(this.ga.bestHistory, '#667eea', 3);

        ctx.fillStyle = '#667eea';
        ctx.fillRect(padding, 15, 15, 15);
        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.fillText('最佳适应度', padding + 25, 27);

        ctx.fillStyle = '#764ba2';
        ctx.fillRect(padding + 100, 15, 15, 15);
        ctx.fillStyle = '#333';
        ctx.fillText('平均适应度', padding + 125, 27);

        ctx.fillStyle = '#333';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('进化曲线', width / 2, 25);
    }

    drawParetoFront() {
        if (!this.ga || !this.ga.paretoFront || this.ga.paretoFront.length === 0) {
            const ctx = this.ctxs.pareto;
            const canvas = this.canvases.pareto;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#999';
            ctx.font = '14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('暂无Pareto前沿数据', canvas.width / 2, canvas.height / 2);
            return;
        }

        const ctx = this.ctxs.pareto;
        const canvas = this.canvases.pareto;
        const width = canvas.width;
        const height = canvas.height;
        const padding = 60;

        ctx.clearRect(0, 0, width, height);

        const objectives = this.ga.paretoFront
            .filter(p => p && p.objectives && p.objectives.length >= 2)
            .map(p => p.objectives);
        
        if (objectives.length === 0) {
            ctx.fillStyle = '#999';
            ctx.font = '14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('暂无有效的Pareto前沿数据', width / 2, height / 2);
            return;
        }

        const minX = Math.min(...objectives.map(o => o[0]));
        const maxX = Math.max(...objectives.map(o => o[0]));
        const minY = Math.min(...objectives.map(o => o[1]));
        const maxY = Math.max(...objectives.map(o => o[1]));
        const rangeX = (maxX - minX) * 1.1 || 1;
        const rangeY = (maxY - minY) * 1.1 || 1;
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;

        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 5; i++) {
            const y = padding + (height - 2 * padding) * i / 5;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();
            
            const x = padding + (width - 2 * padding) * i / 5;
            ctx.beginPath();
            ctx.moveTo(x, padding);
            ctx.lineTo(x, height - padding);
            ctx.stroke();
        }

        ctx.strokeStyle = '#ff7f7f';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        objectives.sort((a, b) => a[0] - b[0]);
        objectives.forEach((obj, i) => {
            const x = padding + (width - 2 * padding) * (obj[0] - (centerX - rangeX/2)) / rangeX;
            const y = height - padding - (height - 2 * padding) * (obj[1] - (centerY - rangeY/2)) / rangeY;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        objectives.forEach(obj => {
            const x = padding + (width - 2 * padding) * (obj[0] - (centerX - rangeX/2)) / rangeX;
            const y = height - padding - (height - 2 * padding) * (obj[1] - (centerY - rangeY/2)) / rangeY;
            
            ctx.fillStyle = 'rgba(102, 126, 234, 0.3)';
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#667eea';
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.fillStyle = '#333';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Pareto前沿分布', width / 2, 25);

        ctx.font = '12px Arial';
        ctx.fillText('目标函数1', width / 2, height - 15);

        ctx.save();
        ctx.translate(20, height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('目标函数2', 0, 0);
        ctx.restore();

        ctx.font = '11px Arial';
        ctx.fillStyle = '#666';
        ctx.textAlign = 'left';
        ctx.fillText(`解数量: ${objectives.length}`, padding, padding - 10);
        ctx.fillText(`目标1范围: [${minX.toFixed(2)}, ${maxX.toFixed(2)}]`, padding, padding + 8);
        ctx.fillText(`目标2范围: [${minY.toFixed(2)}, ${maxY.toFixed(2)}]`, padding, padding + 26);
    }

    drawCompareGraph() {
        if (this.compareResults.length === 0) return;

        const ctx = this.ctxs.compare;
        const canvas = this.canvases.compare;
        const width = canvas.width;
        const height = canvas.height;
        const padding = 50;

        ctx.clearRect(0, 0, width, height);

        const colors = ['#667eea', '#764ba2', '#28a745', '#ffc107', '#dc3545', '#17a2b8'];
        const maxGenerations = Math.max(...this.compareResults.map(r => r.results.bestHistory.length));

        const allValues = this.compareResults.flatMap(r => r.results.bestHistory);
        const minVal = Math.min(...allValues) * 0.95;
        const maxVal = Math.max(...allValues) * 1.05;
        const range = maxVal - minVal || 1;

        this.compareResults.forEach((result, idx) => {
            const data = result.results.bestHistory;
            const color = colors[idx % colors.length];

            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();

            data.forEach((value, i) => {
                const x = padding + (width - 2 * padding) * i / (maxGenerations - 1 || 1);
                const y = height - padding - (height - 2 * padding) * (value - minVal) / range;

                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            });
            ctx.stroke();

            ctx.fillStyle = color;
            ctx.fillRect(padding, padding - 20 + idx * 20, 10, 10);
            ctx.fillStyle = '#333';
            ctx.font = '11px Arial';
            ctx.fillText(`${result.problemType} (${result.parameters.generations}代)`, padding + 15, padding - 12 + idx * 20);
        });

        const tableHtml = `
            <table>
                <thead>
                    <tr>
                        <th>问题类型</th>
                        <th>种群大小</th>
                        <th>变异率</th>
                        <th>最佳适应度</th>
                    </tr>
                </thead>
                <tbody>
                    ${this.compareResults.map((r, i) => `
                        <tr>
                            <td style="color: ${colors[i % colors.length]}">${r.problemType}</td>
                            <td>${r.parameters.populationSize}</td>
                            <td>${r.parameters.mutationRate}</td>
                            <td>${r.results.bestHistory[r.results.bestHistory.length - 1].toFixed(4)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        document.getElementById('compareTable').innerHTML = tableHtml;
    }

    startEvolution() {
        const problemType = document.getElementById('problemType').value;
        const populationSize = parseInt(document.getElementById('populationSize').value);
        const mutationRate = parseFloat(document.getElementById('mutationRate').value);
        const crossoverRate = parseFloat(document.getElementById('crossoverRate').value);
        const generations = parseInt(document.getElementById('generations').value);
        const isMultiObjective = document.getElementById('multiObjective').checked;

        let problemData;
        switch (problemType) {
            case 'tsp':
                problemData = { cities: this.cities };
                break;
            case 'knapsack':
                problemData = { items: this.knapsackItems, capacity: this.knapsackCapacity };
                break;
            case 'pathPlanning':
                problemData = { ...this.pathData };
                break;
            default:
                problemData = {
                    functionType: document.getElementById('functionType').value,
                    dimensions: parseInt(document.getElementById('dimensions').value)
                };
        }

        this.ga = new GeneticAlgorithm({
            populationSize,
            mutationRate,
            crossoverRate,
            generations,
            problemType,
            problemData,
            isMultiObjective
        });

        this.ga.isRunning = true;
        this.isPaused = false;

        document.getElementById('startBtn').disabled = true;
        document.getElementById('pauseBtn').disabled = false;
        document.getElementById('pauseBtn').textContent = '⏸️ 暂停';

        this.runEvolution();
    }

    runEvolution() {
        if (!this.ga || !this.ga.isRunning) return;
        if (this.ga.isPaused) return;

        if (this.ga.currentGeneration >= this.ga.generations) {
            this.ga.isRunning = false;
            document.getElementById('startBtn').disabled = false;
            document.getElementById('pauseBtn').disabled = true;

            this.currentResult = {
                problemType: this.ga.problemType,
                parameters: {
                    populationSize: this.ga.populationSize,
                    mutationRate: this.ga.mutationRate,
                    crossoverRate: this.ga.crossoverRate,
                    generations: this.ga.generations
                },
                results: {
                    bestFitness: this.ga.bestHistory[this.ga.bestHistory.length - 1],
                    bestHistory: this.ga.bestHistory,
                    fitnessHistory: this.ga.fitnessHistory,
                    paretoFront: this.ga.paretoFront
                },
                timestamp: Date.now()
            };
            return;
        }

        const result = this.ga.evolve();

        document.getElementById('currentGen').textContent = result.generation;
        document.getElementById('bestFitness').textContent = result.bestFitness.toFixed(6);
        document.getElementById('avgFitness').textContent = result.avgFitness.toFixed(6);

        if (this.ga.isMultiObjective && result.paretoFront) {
            document.getElementById('paretoCount').textContent = result.paretoFront.length;
            this.drawParetoFront();
        }

        if (this.ga.problemType === 'tsp') {
            this.drawCities(result.bestIndividual);
            const distance = TSPSolver.calculateTotalDistance(result.bestIndividual, this.cities);
            document.getElementById('totalDistance').textContent = distance.toFixed(2);
        } else if (this.ga.problemType === 'knapsack') {
            this.drawKnapsack(result.bestIndividual);
            const knapResult = this.ga.calculateKnapsackValues(result.bestIndividual);
            document.getElementById('totalValue').textContent = knapResult.value;
            document.getElementById('totalWeight').textContent = knapResult.weight;
        } else if (this.ga.problemType === 'pathPlanning') {
            this.drawPathGrid(result.bestIndividual);
            const pathResult = this.ga.calculatePathValues(result.bestIndividual);
            document.getElementById('pathDistance').textContent = pathResult.distance.toFixed(2);
            document.getElementById('collisionCount').textContent = pathResult.collisions;
        } else {
            this.drawFunctionContour(result.bestIndividual);
        }

        this.drawFitnessCurve();

        setTimeout(() => this.runEvolution(), 30);
    }

    togglePause() {
        if (!this.ga) return;

        this.ga.isPaused = !this.ga.isPaused;
        const pauseBtn = document.getElementById('pauseBtn');

        if (this.ga.isPaused) {
            pauseBtn.textContent = '▶️ 继续';
        } else {
            pauseBtn.textContent = '⏸️ 暂停';
            this.runEvolution();
        }
    }

    reset() {
        this.ga = null;
        this.currentResult = null;
        document.getElementById('currentGen').textContent = '0';
        document.getElementById('bestFitness').textContent = '-';
        document.getElementById('avgFitness').textContent = '-';
        document.getElementById('startBtn').disabled = false;
        document.getElementById('pauseBtn').disabled = true;
        document.getElementById('pauseBtn').textContent = '⏸️ 暂停';

        Object.values(this.ctxs).forEach(ctx => {
            ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        });

        const problemType = document.getElementById('problemType').value;
        if (problemType === 'tsp') {
            this.drawCities();
        } else if (problemType === 'knapsack') {
            this.drawKnapsack();
        } else if (problemType === 'pathPlanning') {
            this.drawPathGrid();
        } else {
            this.drawFunctionContour();
        }
    }

    async saveResult() {
        if (!this.currentResult) {
            alert('请先运行遗传算法！');
            return;
        }

        try {
            const response = await fetch('/api/save-result', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(this.currentResult)
            });

            const data = await response.json();
            if (data.success) {
                alert('结果保存成功！');
                this.loadHistory();
            }
        } catch (error) {
            console.error('保存失败:', error);
            alert('保存失败，请确保服务器正在运行。');
        }
    }

    async loadHistory() {
        try {
            const response = await fetch('/api/results');
            const data = await response.json();

            if (data.success && data.results.length > 0) {
                const historyList = document.getElementById('historyList');
                historyList.innerHTML = data.results.slice(-10).reverse().map(result => `
                    <div class="history-item" data-id="${result.timestamp}">
                        <div class="problem-type">${result.problemType}</div>
                        <div>代数: ${result.parameters.generations}</div>
                        <div class="fitness">最佳适应度: ${result.results.bestFitness.toFixed(6)}</div>
                    </div>
                `).join('');
            }
        } catch (error) {
            console.log('无法加载历史记录:', error);
        }
    }

    addToCompare() {
        if (!this.currentResult) {
            alert('请先运行遗传算法！');
            return;
        }

        if (this.compareResults.length >= 5) {
            alert('最多对比5个结果，请先清空！');
            return;
        }

        this.compareResults.push({ ...this.currentResult });
        this.updateCompareList();
        this.drawCompareGraph();
    }

    clearCompare() {
        this.compareResults = [];
        this.updateCompareList();
        this.ctxs.compare.clearRect(0, 0, this.canvases.compare.width, this.canvases.compare.height);
        document.getElementById('compareTable').innerHTML = '';
    }

    updateCompareList() {
        const list = document.getElementById('compareList');
        if (this.compareResults.length === 0) {
            list.innerHTML = '<div class="empty-message">暂无对比数据</div>';
            return;
        }

        list.innerHTML = this.compareResults.map((r, i) => `
            <div class="compare-item">
                <span>${r.problemType} (${r.parameters.generations}代)</span>
                <button class="remove-btn" onclick="app.removeFromCompare(${i})">×</button>
            </div>
        `).join('');
    }

    removeFromCompare(index) {
        this.compareResults.splice(index, 1);
        this.updateCompareList();
        this.drawCompareGraph();
    }

    exportJSON() {
        if (!this.currentResult) {
            alert('请先运行遗传算法！');
            return;
        }

        const json = JSON.stringify(this.currentResult, null, 2);
        ResultExporter.download(json, `ga_result_${Date.now()}.json`, 'application/json');
    }

    exportCSV() {
        if (!this.currentResult) {
            alert('请先运行遗传算法！');
            return;
        }

        const csv = ResultExporter.toCSV(this.currentResult);
        ResultExporter.download(csv, `ga_result_${Date.now()}.csv`, 'text/csv');
    }
}

let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new App();
});
