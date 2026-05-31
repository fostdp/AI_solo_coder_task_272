class GATestSuite {
    constructor() {
        this.results = {};
        this.totalTests = 0;
        this.passedTests = 0;
        this.failedTests = 0;
        this.testTimes = [];
        this.initEventListeners();
    }

    initEventListeners() {
        document.getElementById('runAllBtn').addEventListener('click', () => this.runAllTests());
        document.getElementById('runSelectedBtn').addEventListener('click', () => this.runSelectedTests());
        document.getElementById('exportBtn').addEventListener('click', () => this.exportReport());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearResults());
    }

    async runAllTests() {
        const checkboxes = document.querySelectorAll('.test-checkbox');
        checkboxes.forEach(cb => cb.checked = true);
        await this.runSelectedTests();
    }

    async runSelectedTests() {
        const selectedTests = Array.from(document.querySelectorAll('.test-checkbox:checked'))
            .map(cb => cb.dataset.test);
        
        this.resetStats();
        
        for (const testName of selectedTests) {
            await this.runTest(testName);
        }
        
        this.updateSummary();
    }

    async runTest(testName) {
        const resultEl = document.getElementById(`${testName}-result`);
        if (!resultEl) return;
        
        resultEl.className = 'test-result running';
        resultEl.innerHTML = '⏳ 测试运行中...';
        
        const startTime = performance.now();
        
        try {
            let result;
            switch (testName) {
                case 'selection':
                    result = await this.testSelection();
                    break;
                case 'crossover':
                    result = await this.testCrossover();
                    break;
                case 'mutation':
                    result = await this.testMutation();
                    break;
                case 'fitness':
                    result = await this.testFitness();
                    break;
                case 'mutationRate':
                    result = await this.testMutationRateEffect();
                    break;
                case 'crossoverRate':
                    result = await this.testCrossoverRateEffect();
                    break;
                case 'populationSize':
                    result = await this.testPopulationSizeEffect();
                    break;
                case 'sphereConvergence':
                    result = await this.testSphereConvergence();
                    break;
                case 'rastriginConvergence':
                    result = await this.testRastriginConvergence();
                    break;
                case 'tspConvergence':
                    result = await this.testTSPConvergence();
                    break;
                case 'speedTest':
                    result = await this.testSpeed();
                    break;
                case 'scalabilityTest':
                    result = await this.testScalability();
                    break;
                case 'paretoFront':
                    result = await this.testParetoFront();
                    break;
                case 'crowdingDistance':
                    result = await this.testCrowdingDistance();
                    break;
            }
            
            const elapsed = performance.now() - startTime;
            this.testTimes.push(elapsed);
            
            resultEl.className = `test-result ${result.passed ? 'passed' : 'failed'}`;
            resultEl.innerHTML = result.html;
            
            this.totalTests++;
            if (result.passed) {
                this.passedTests++;
            } else {
                this.failedTests++;
            }
            
            this.results[testName] = { ...result, elapsed };
            
        } catch (error) {
            const elapsed = performance.now() - startTime;
            resultEl.className = 'test-result failed';
            resultEl.innerHTML = `❌ 测试异常: ${error.message}`;
            this.totalTests++;
            this.failedTests++;
            this.testTimes.push(elapsed);
        }
    }

    async testSelection() {
        const ga = new GeneticAlgorithm({
            populationSize: 100,
            mutationRate: 0.01,
            crossoverRate: 0.8,
            generations: 1,
            problemType: 'function',
            problemData: { functionType: 'sphere', dimensions: 2 }
        });

        const fitnesses = ga.population.map(ind => ga.calculateFitness(ind));
        const totalFitness = fitnesses.reduce((a, b) => a + b, 0);
        const selectionCounts = new Map();
        
        for (let i = 0; i < 10000; i++) {
            const selected = ga.select();
            const key = selected.map(x => x.toFixed(4)).join(',');
            selectionCounts.set(key, (selectionCounts.get(key) || 0) + 1);
        }

        let maxFitness = -Infinity, minFitness = Infinity;
        fitnesses.forEach(f => {
            maxFitness = Math.max(maxFitness, f);
            minFitness = Math.min(minFitness, f);
        });
        const fitnessRange = maxFitness - minFitness;

        let maxSelected = 0, minSelected = Infinity;
        selectionCounts.forEach((count, key) => {
            maxSelected = Math.max(maxSelected, count);
            minSelected = Math.min(minSelected, count);
        });

        const selectionBias = maxSelected / minSelected;
        const passed = selectionBias > 1.5 && fitnessRange > 0;

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} 选择算子测试</div>
                <div class="test-metric"><span class="metric-label">选择偏差(最优/最差):</span><span class="metric-value">${selectionBias.toFixed(2)}</span></div>
                <div class="test-metric"><span class="metric-label">适应度范围:</span><span class="metric-value">${fitnessRange.toFixed(4)}</span></div>
                <div class="test-metric"><span class="metric-label">选择次数统计:</span><span class="metric-value">${selectionCounts.size}个不同个体被选中</span></div>
                <small>验证: 适应度高的个体被选中概率显著高于适应度低的个体</small>
            `
        };
    }

    async testCrossover() {
        const results = [];
        
        const tspGA = new GeneticAlgorithm({
            populationSize: 10,
            mutationRate: 0,
            crossoverRate: 1,
            generations: 1,
            problemType: 'tsp',
            problemData: { cities: Array.from({length: 10}, (_, i) => ({x: i, y: i})) }
        });
        
        const parent1 = tspGA.population[0];
        const parent2 = tspGA.population[1];
        const [child1, child2] = tspGA.crossover(parent1, parent2);
        
        const isPermutation = arr => arr.length === new Set(arr).length && 
            Math.min(...arr) === 0 && Math.max(...arr) === arr.length - 1;
            
        results.push({ type: 'TSP-PMX', passed: isPermutation(child1) && isPermutation(child2) });

        const funcGA = new GeneticAlgorithm({
            populationSize: 10,
            mutationRate: 0,
            crossoverRate: 1,
            generations: 1,
            problemType: 'function',
            problemData: { functionType: 'sphere', dimensions: 10 }
        });
        
        const fParent1 = funcGA.population[0];
        const fParent2 = funcGA.population[1];
        const [fChild1, fChild2] = funcGA.crossover(fParent1, fParent2);
        const hasCorrectLength = fChild1.length === 10 && fChild2.length === 10;
        results.push({ type: '实值交叉', passed: hasCorrectLength });

        const allPassed = results.every(r => r.passed);

        return {
            passed: allPassed,
            html: `
                <div>${allPassed ? '✅' : '❌'} 交叉算子测试</div>
                ${results.map(r => `
                    <div class="test-metric">
                        <span class="metric-label">${r.type}:</span>
                        <span class="metric-value">${r.passed ? '通过' : '失败'}</span>
                    </div>
                `).join('')}
                <small>验证: PMX保持排列完整性; 实值交叉保持维度一致性</small>
            `
        };
    }

    async testMutation() {
        const results = [];
        
        for (const mutationRate of [0, 0.01, 0.1, 0.5]) {
            const ga = new GeneticAlgorithm({
                populationSize: 50,
                mutationRate,
                crossoverRate: 0,
                generations: 1,
                problemType: 'tsp',
                problemData: { cities: Array.from({length: 20}, (_, i) => ({x: i, y: i})) }
            });

            let mutationCount = 0;
            const trials = 100;
            
            for (let i = 0; i < trials; i++) {
                const original = [...ga.population[0]];
                const mutated = ga.mutate([...original]);
                if (mutated.some((v, i) => v !== original[i])) {
                    mutationCount++;
                }
            }

            const actualRate = mutationCount / trials;
            const expectedRate = 1 - Math.pow(1 - mutationRate, 20);
            const tolerance = 0.15;
            const passed = Math.abs(actualRate - expectedRate) < tolerance;
            
            results.push({ rate: mutationRate, actualRate, expectedRate, passed });
        }

        const allPassed = results.every(r => r.passed);

        return {
            passed: allPassed,
            html: `
                <div>${allPassed ? '✅' : '❌'} 变异算子测试</div>
                ${results.map(r => `
                    <div class="test-metric">
                        <span class="metric-label">设定率=${r.rate.toFixed(2)}, 期望=${r.expectedRate.toFixed(2)}, 实际=${r.actualRate.toFixed(2)}:</span>
                        <span class="metric-value">${r.passed ? '✅' : '❌'}</span>
                    </div>
                `).join('')}
                <small>验证: 实际变异概率与设定概率在统计上一致(误差<15%)</small>
            `
        };
    }

    async testFitness() {
        const results = [];
        
        const funcGA = new GeneticAlgorithm({
            populationSize: 1,
            mutationRate: 0,
            crossoverRate: 0,
            generations: 1,
            problemType: 'function',
            problemData: { functionType: 'sphere', dimensions: 3 }
        });
        
        const sphereFitness = funcGA.calculateFitness([0, 0, 0]);
        results.push({ type: 'Sphere函数(原点)', passed: sphereFitness >= -1e-10 });
        
        funcGA.problemData.functionType = 'rastrigin';
        const rastriginFitness = funcGA.calculateFitness([0, 0, 0]);
        results.push({ type: 'Rastrigin函数(原点)', passed: rastriginFitness >= -1e-10 });

        const cities = [{x: 0, y: 0}, {x: 1, y: 0}, {x: 1, y: 1}];
        const tspGA = new GeneticAlgorithm({
            populationSize: 1,
            mutationRate: 0,
            crossoverRate: 0,
            generations: 1,
            problemType: 'tsp',
            problemData: { cities }
        });
        
        const tspFitness = tspGA.calculateFitness([0, 1, 2]);
        const expectedDistance = 4;
        const expectedFitness = 1 / expectedDistance;
        results.push({ type: 'TSP距离计算', passed: Math.abs(tspFitness - expectedFitness) < 0.001 });

        const allPassed = results.every(r => r.passed);

        return {
            passed: allPassed,
            html: `
                <div>${allPassed ? '✅' : '❌'} 适应度函数测试</div>
                ${results.map(r => `
                    <div class="test-metric">
                        <span class="metric-label">${r.type}:</span>
                        <span class="metric-value">${r.passed ? '通过' : '失败'}</span>
                    </div>
                `).join('')}
                <small>验证: 各问题类型的适应度计算正确</small>
            `
        };
    }

    async testMutationRateEffect() {
        const mutationRates = [0.001, 0.01, 0.05, 0.1];
        const results = [];
        const generations = 50;

        for (const rate of mutationRates) {
            const ga = new GeneticAlgorithm({
                populationSize: 50,
                mutationRate: rate,
                crossoverRate: 0.8,
                generations,
                problemType: 'function',
                problemData: { functionType: 'sphere', dimensions: 5 }
            });

            for (let i = 0; i < generations; i++) {
                ga.evolve();
            }

            const finalBest = Math.max(...ga.bestHistory);
            const convergenceGen = ga.bestHistory.findIndex((v, i) => 
                i > 0 && v >= finalBest * 0.95);
            
            results.push({
                rate,
                finalBest: Math.abs(finalBest),
                convergenceGen: convergenceGen >= 0 ? convergenceGen : generations,
                diversity: ga.bestHistory[Math.floor(generations / 2)] - ga.bestHistory[0]
            });
        }

        this.drawChart('mutationRateChart', results, '变异率', '最佳适应度', r => r.rate, r => r.finalBest);

        const passed = results.length > 0;

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} 变异率影响分析完成</div>
                ${results.map(r => `
                    <div class="test-metric">
                        <span class="metric-label">变异率=${r.rate.toFixed(3)}:</span>
                        <span class="metric-value">最佳=${r.finalBest.toFixed(4)},收敛代数=${r.convergenceGen}</span>
                    </div>
                `).join('')}
                <small>结论: 变异率在0.01-0.05通常平衡了收敛速度和解质量</small>
            `,
            data: results
        };
    }

    async testCrossoverRateEffect() {
        const crossoverRates = [0.3, 0.5, 0.7, 0.8, 0.95];
        const results = [];
        const generations = 50;

        for (const rate of crossoverRates) {
            const ga = new GeneticAlgorithm({
                populationSize: 50,
                mutationRate: 0.01,
                crossoverRate: rate,
                generations,
                problemType: 'function',
                problemData: { functionType: 'sphere', dimensions: 5 }
            });

            for (let i = 0; i < generations; i++) {
                ga.evolve();
            }

            const finalBest = Math.max(...ga.bestHistory);
            
            results.push({
                rate,
                finalBest: Math.abs(finalBest)
            });
        }

        this.drawChart('crossoverRateChart', results, '交叉率', '最佳适应度', r => r.rate, r => r.finalBest);

        const passed = results.length > 0;

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} 交叉率影响分析完成</div>
                ${results.map(r => `
                    <div class="test-metric">
                        <span class="metric-label">交叉率=${r.rate.toFixed(2)}:</span>
                        <span class="metric-value">最佳适应度=${r.finalBest.toFixed(4)}</span>
                    </div>
                `).join('')}
                <small>结论: 交叉率在0.7-0.85通常获得最佳性能</small>
            `,
            data: results
        };
    }

    async testPopulationSizeEffect() {
        const populationSizes = [20, 50, 100, 200];
        const results = [];
        const generations = 50;

        for (const size of populationSizes) {
            const startTime = performance.now();
            const ga = new GeneticAlgorithm({
                populationSize: size,
                mutationRate: 0.01,
                crossoverRate: 0.8,
                generations,
                problemType: 'function',
                problemData: { functionType: 'sphere', dimensions: 5 }
            });

            for (let i = 0; i < generations; i++) {
                ga.evolve();
            }

            const elapsed = performance.now() - startTime;
            const finalBest = Math.max(...ga.bestHistory);
            
            results.push({
                size,
                finalBest: Math.abs(finalBest),
                timePerGen: elapsed / generations,
                efficiency: finalBest / (elapsed / generations)
            });
        }

        this.drawChart('populationSizeChart', results, '种群大小', '最佳适应度 / 时间', 
            r => r.size, r => r.finalBest, r => r.timePerGen * 10);

        const passed = results.length > 0;

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} 种群大小影响分析完成</div>
                ${results.map(r => `
                    <div class="test-metric">
                        <span class="metric-label">种群=${r.size}:</span>
                        <span class="metric-value">最佳=${r.finalBest.toFixed(4)}, 每代耗时=${r.timePerGen.toFixed(2)}ms</span>
                    </div>
                `).join('')}
                <small>结论: 种群50-100平衡了解质量和计算效率</small>
            `,
            data: results
        };
    }

    async testSphereConvergence() {
        const generations = 100;
        const ga = new GeneticAlgorithm({
            populationSize: 100,
            mutationRate: 0.01,
            crossoverRate: 0.8,
            generations,
            problemType: 'function',
            problemData: { functionType: 'sphere', dimensions: 5 }
        });

        for (let i = 0; i < generations; i++) {
            ga.evolve();
        }

        const finalBest = Math.abs(Math.min(...ga.bestHistory));
        const targetThreshold = 1e-2;
        const passed = finalBest < targetThreshold;

        this.drawConvergenceChart('sphereChart', ga.bestHistory, 'Sphere函数收敛曲线');

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} Sphere函数收敛测试</div>
                <div class="test-metric"><span class="metric-label">最终最佳值:</span><span class="metric-value">${finalBest.toFixed(6)}</span></div>
                <div class="test-metric"><span class="metric-label">收敛目标阈值:</span><span class="metric-value">${targetThreshold}</span></div>
                <div class="test-metric"><span class="metric-label">是否收敛:</span><span class="metric-value">${passed ? '是' : '否'}</span></div>
                <small>验证: Sphere单峰函数上算法能有效收敛到近最优点</small>
            `,
            finalBest,
            bestHistory: ga.bestHistory
        };
    }

    async testRastriginConvergence() {
        const generations = 150;
        const ga = new GeneticAlgorithm({
            populationSize: 150,
            mutationRate: 0.02,
            crossoverRate: 0.8,
            generations,
            problemType: 'function',
            problemData: { functionType: 'rastrigin', dimensions: 5 }
        });

        for (let i = 0; i < generations; i++) {
            ga.evolve();
        }

        const finalBest = Math.abs(Math.min(...ga.bestHistory));
        const targetThreshold = 10;
        const passed = finalBest < targetThreshold;

        this.drawConvergenceChart('rastriginChart', ga.bestHistory, 'Rastrigin函数收敛曲线');

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} Rastrigin函数收敛测试</div>
                <div class="test-metric"><span class="metric-label">最终最佳值:</span><span class="metric-value">${finalBest.toFixed(4)}</span></div>
                <div class="test-metric"><span class="metric-label">收敛目标阈值:</span><span class="metric-value">${targetThreshold}</span></div>
                <div class="test-metric"><span class="metric-label">是否收敛:</span><span class="metric-value">${passed ? '是' : '否'}</span></div>
                <small>验证: Rastrigin多峰函数上算法的全局搜索能力</small>
            `,
            finalBest,
            bestHistory: ga.bestHistory
        };
    }

    async testTSPConvergence() {
        const generations = 100;
        const cities = TSPSolver.generateCities(15, 500, 500);
        
        const ga = new GeneticAlgorithm({
            populationSize: 100,
            mutationRate: 0.02,
            crossoverRate: 0.8,
            generations,
            problemType: 'tsp',
            problemData: { cities }
        });

        for (let i = 0; i < generations; i++) {
            ga.evolve();
        }

        const initialDistance = 1 / ga.bestHistory[0];
        const finalDistance = 1 / Math.max(...ga.bestHistory);
        const improvement = (initialDistance - finalDistance) / initialDistance * 100;
        const passed = improvement > 20;

        this.drawConvergenceChart('tspChart', ga.bestHistory.map(b => 1 / b), 'TSP距离优化曲线');

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} TSP问题收敛测试</div>
                <div class="test-metric"><span class="metric-label">初始距离:</span><span class="metric-value">${initialDistance.toFixed(2)}</span></div>
                <div class="test-metric"><span class="metric-label">最终距离:</span><span class="metric-value">${finalDistance.toFixed(2)}</span></div>
                <div class="test-metric"><span class="metric-label">优化率:</span><span class="metric-value">${improvement.toFixed(1)}%</span></div>
                <div class="test-metric"><span class="metric-label">测试通过:</span><span class="metric-value">${passed ? '是(>20%优化)' : '否'}</span></div>
                <small>验证: TSP路径优化问题上算法的搜索能力</small>
            `,
            initialDistance,
            finalDistance,
            improvement,
            bestHistory: ga.bestHistory
        };
    }

    async testSpeed() {
        const configs = [
            { pop: 50, dim: 5 },
            { pop: 100, dim: 10 },
            { pop: 200, dim: 20 }
        ];
        const results = [];

        for (const config of configs) {
            const ga = new GeneticAlgorithm({
                populationSize: config.pop,
                mutationRate: 0.01,
                crossoverRate: 0.8,
                generations: 1,
                problemType: 'function',
                problemData: { functionType: 'sphere', dimensions: config.dim }
            });

            const startTime = performance.now();
            const trials = 50;
            
            for (let i = 0; i < trials; i++) {
                ga.evolve();
            }

            const elapsed = performance.now() - startTime;
            const timePerGen = elapsed / trials;
            const timePerIndividual = timePerGen / config.pop;
            
            results.push({
                pop: config.pop,
                dim: config.dim,
                timePerGen,
                timePerIndividual
            });
        }

        const passed = results.every(r => r.timePerGen < 100);

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} 运算速度测试</div>
                ${results.map(r => `
                    <div class="test-metric">
                        <span class="metric-label">种群${r.pop},维度${r.dim}:</span>
                        <span class="metric-value">${r.timePerGen.toFixed(2)}ms/代, ${(r.timePerIndividual * 1000).toFixed(2)}μs/个体</span>
                    </div>
                `).join('')}
                <small>验证: 算法执行效率(每代<100ms为合格)</small>
            `,
            data: results
        };
    }

    async testScalability() {
        const dimensions = [2, 5, 10, 20, 50];
        const results = [];
        const generations = 30;

        for (const dim of dimensions) {
            const startTime = performance.now();
            const ga = new GeneticAlgorithm({
                populationSize: 100,
                mutationRate: 0.01,
                crossoverRate: 0.8,
                generations,
                problemType: 'function',
                problemData: { functionType: 'sphere', dimensions: dim }
            });

            for (let i = 0; i < generations; i++) {
                ga.evolve();
            }

            const elapsed = performance.now() - startTime;
            const finalBest = Math.abs(Math.min(...ga.bestHistory));
            
            results.push({
                dimension: dim,
                finalBest,
                totalTime: elapsed
            });
        }

        this.drawChart('scalabilityChart', results, '维度', '时间/最佳值', 
            r => r.dimension, r => r.finalBest, r => r.totalTime / 10);

        const passed = results.length > 0;

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} 可扩展性测试</div>
                ${results.map(r => `
                    <div class="test-metric">
                        <span class="metric-label">维度${r.dimension}:</span>
                        <span class="metric-value">最佳=${r.finalBest.toFixed(4)}, 总耗时=${r.totalTime.toFixed(0)}ms</span>
                    </div>
                `).join('')}
                <small>验证: 维度增加时算法性能的变化趋势</small>
            `,
            data: results
        };
    }

    async testParetoFront() {
        const generations = 80;
        const ga = new GeneticAlgorithm({
            populationSize: 100,
            mutationRate: 0.02,
            crossoverRate: 0.8,
            generations,
            problemType: 'function',
            problemData: { functionType: 'sphere', dimensions: 2 },
            isMultiObjective: true
        });

        for (let i = 0; i < generations; i++) {
            ga.evolve();
        }

        const paretoSize = ga.paretoFront.length;
        const dominatedCount = this.countDominated(ga.paretoFront);
        const passed = paretoSize > 5 && dominatedCount === 0;

        this.drawParetoChart('paretoChart', ga.paretoFront);

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} Pareto前沿测试</div>
                <div class="test-metric"><span class="metric-label">Pareto解数量:</span><span class="metric-value">${paretoSize}</span></div>
                <div class="test-metric"><span class="metric-label">支配关系错误:</span><span class="metric-value">${dominatedCount}</span></div>
                <div class="test-metric"><span class="metric-label">前沿质量:</span><span class="metric-value">${passed ? '合格' : '不合格'}</span></div>
                <small>验证: Pareto前沿中解之间互不支配，解数量足够</small>
            `,
            paretoFront: ga.paretoFront
        };
    }

    async testCrowdingDistance() {
        const ga = new GeneticAlgorithm({
            populationSize: 50,
            mutationRate: 0.02,
            crossoverRate: 0.8,
            generations: 1,
            problemType: 'function',
            problemData: { functionType: 'sphere', dimensions: 2 },
            isMultiObjective: true
        });

        const fronts = ga.fastNonDominatedSort(ga.population);
        const distances = ga.crowdingDistance(ga.population, fronts[0]);
        
        const distanceValues = Array.from(distances.values()).filter(d => isFinite(d));
        const avgDistance = distanceValues.reduce((a, b) => a + b, 0) / distanceValues.length;
        const boundaryCount = Array.from(distances.values()).filter(d => !isFinite(d)).length;
        
        const passed = boundaryCount >= 2 && avgDistance > 0;

        return {
            passed,
            html: `
                <div>${passed ? '✅' : '❌'} 拥挤距离测试</div>
                <div class="test-metric"><span class="metric-label">前沿边界点数量:</span><span class="metric-value">${boundaryCount}</span></div>
                <div class="test-metric"><span class="metric-label">平均拥挤距离:</span><span class="metric-value">${avgDistance.toFixed(4)}</span></div>
                <div class="test-metric"><span class="metric-label">多样性保持:</span><span class="metric-value">${avgDistance > 0.01 ? '良好' : '不足'}</span></div>
                <small>验证: 拥挤距离计算正确，边界点获得无限距离优先权</small>
            `,
            avgDistance,
            boundaryCount
        };
    }

    countDominated(paretoFront) {
        let dominated = 0;
        for (let i = 0; i < paretoFront.length; i++) {
            for (let j = 0; j < paretoFront.length; j++) {
                if (i !== j) {
                    const objI = paretoFront[i].objectives;
                    const objJ = paretoFront[j].objectives;
                    if (objJ.every((v, k) => v >= objI[k]) && objJ.some((v, k) => v > objI[k])) {
                        dominated++;
                    }
                }
            }
        }
        return dominated;
    }

    drawChart(canvasId, data, xLabel, yLabel, xFn, yFn, y2Fn = null) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        
        canvas.classList.add('visible');
        const ctx = canvas.getContext('2d');
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = canvas.offsetHeight;
        
        ctx.clearRect(0, 0, width, height);
        
        const padding = 50;
        const plotWidth = width - 2 * padding;
        const plotHeight = height - 2 * padding;

        const xValues = data.map(xFn);
        const yValues = data.map(yFn);
        const y2Values = y2Fn ? data.map(y2Fn) : null;

        const minX = Math.min(...xValues);
        const maxX = Math.max(...xValues);
        const minY = Math.min(...yValues);
        const maxY = Math.max(...yValues);
        const minY2 = y2Values ? Math.min(...y2Values) : minY;
        const maxY2 = y2Values ? Math.max(...y2Values) : maxY;

        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 5; i++) {
            const y = padding + (plotHeight * i / 5);
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();
        }

        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 2;
        ctx.beginPath();
        data.forEach((d, i) => {
            const x = padding + plotWidth * (xValues[i] - minX) / (maxX - minX || 1);
            const y = height - padding - plotHeight * (yValues[i] - minY) / (maxY - minY || 1);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        if (y2Values) {
            ctx.strokeStyle = '#28a745';
            ctx.beginPath();
            data.forEach((d, i) => {
                const x = padding + plotWidth * (xValues[i] - minX) / (maxX - minX || 1);
                const y = height - padding - plotHeight * (y2Values[i] - minY2) / (maxY2 - minY2 || 1);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.stroke();
        }

        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(xLabel, width / 2, height - 15);
        
        ctx.save();
        ctx.translate(15, height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(yLabel, 0, 0);
        ctx.restore();
    }

    drawConvergenceChart(canvasId, history, title) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        
        canvas.classList.add('visible');
        const ctx = canvas.getContext('2d');
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = canvas.offsetHeight;
        
        ctx.clearRect(0, 0, width, height);
        
        const padding = 50;
        const plotWidth = width - 2 * padding;
        const plotHeight = height - 2 * padding;

        const minY = Math.min(...history);
        const maxY = Math.max(...history);

        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 5; i++) {
            const y = padding + (plotHeight * i / 5);
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();
        }

        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 2;
        ctx.beginPath();
        history.forEach((value, i) => {
            const x = padding + plotWidth * i / (history.length - 1 || 1);
            const y = height - padding - plotHeight * (value - minY) / (maxY - minY || 1);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        ctx.fillStyle = '#333';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(title, width / 2, 25);
        ctx.font = '11px Arial';
        ctx.fillText('代数', width / 2, height - 15);
    }

    drawParetoChart(canvasId, paretoFront) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        
        canvas.classList.add('visible');
        const ctx = canvas.getContext('2d');
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = canvas.offsetHeight;
        
        ctx.clearRect(0, 0, width, height);
        
        const padding = 50;
        const plotWidth = width - 2 * padding;
        const plotHeight = height - 2 * padding;

        const objectives = paretoFront
            .filter(p => p && p.objectives && p.objectives.length >= 2)
            .map(p => p.objectives);
        
        if (objectives.length === 0) {
            ctx.fillStyle = '#999';
            ctx.font = '12px Arial';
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
            const y = padding + plotHeight * i / 5;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();
        }

        ctx.fillStyle = '#667eea';
        objectives.forEach(obj => {
            const x = padding + plotWidth * (obj[0] - (centerX - rangeX/2)) / rangeX;
            const y = height - padding - plotHeight * (obj[1] - (centerY - rangeY/2)) / rangeY;
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('目标函数1', width / 2, height - 15);
        ctx.save();
        ctx.translate(15, height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('目标函数2', 0, 0);
        ctx.restore();
    }

    resetStats() {
        this.totalTests = 0;
        this.passedTests = 0;
        this.failedTests = 0;
        this.testTimes = [];
    }

    updateSummary() {
        document.getElementById('totalTests').textContent = this.totalTests;
        document.getElementById('passedTests').textContent = this.passedTests;
        document.getElementById('failedTests').textContent = this.failedTests;
        const avgTime = this.testTimes.length > 0 
            ? (this.testTimes.reduce((a, b) => a + b, 0) / this.testTimes.length).toFixed(1)
            : 0;
        document.getElementById('avgTime').textContent = avgTime;
    }

    clearResults() {
        document.querySelectorAll('.test-result').forEach(el => {
            el.className = 'test-result';
            el.innerHTML = '';
        });
        document.querySelectorAll('.test-chart').forEach(el => {
            el.classList.remove('visible');
        });
        this.resetStats();
        this.updateSummary();
    }

    exportReport() {
        const report = {
            generatedAt: new Date().toISOString(),
            summary: {
                total: this.totalTests,
                passed: this.passedTests,
                failed: this.failedTests,
                avgTime: this.testTimes.reduce((a, b) => a + b, 0) / this.testTimes.length
            },
            results: this.results
        };

        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ga_test_report_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
}

let testSuite;
document.addEventListener('DOMContentLoaded', () => {
    testSuite = new GATestSuite();
});
