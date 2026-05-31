class GeneticAlgorithm {
    constructor(options) {
        this.populationSize = Math.min(options.populationSize, 2000);
        this.mutationRate = options.mutationRate;
        this.crossoverRate = options.crossoverRate;
        this.generations = options.generations;
        this.problemType = options.problemType;
        this.problemData = options.problemData;
        this.isMultiObjective = options.isMultiObjective || false;
        this.objectives = options.objectives || [];
        this.lowerBound = options.lowerBound !== undefined ? options.lowerBound : -5.12;
        this.upperBound = options.upperBound !== undefined ? options.upperBound : 5.12;
        
        this.population = [];
        this.fitnessHistory = [];
        this.bestHistory = [];
        this.paretoFront = [];
        this.currentGeneration = 0;
        this.isRunning = false;
        this.isPaused = false;
        
        this.initializePopulation();
    }

    initializePopulation() {
        this.population = new Array(this.populationSize);
        const batchSize = 100;
        
        for (let batchStart = 0; batchStart < this.populationSize; batchStart += batchSize) {
            const batchEnd = Math.min(batchStart + batchSize, this.populationSize);
            for (let i = batchStart; i < batchEnd; i++) {
                this.population[i] = this.createIndividual();
            }
        }
    }

    createIndividual() {
        switch (this.problemType) {
            case 'tsp':
                const cityCount = this.problemData.cities.length;
                const cities = new Array(cityCount);
                for (let i = 0; i < cityCount; i++) {
                    cities[i] = i;
                }
                for (let i = cityCount - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [cities[i], cities[j]] = [cities[j], cities[i]];
                }
                return cities;
            case 'knapsack':
                const items = this.problemData.items;
                const itemCount = items.length;
                const individual = new Array(itemCount);
                for (let i = 0; i < itemCount; i++) {
                    individual[i] = Math.random() > 0.5 ? 1 : 0;
                }
                return individual;
            case 'pathPlanning':
                const start = this.problemData.start;
                const end = this.problemData.end;
                const pathLength = this.problemData.pathLength || 20;
                const path = new Array(pathLength);
                path[0] = { ...start };
                let current = { ...start };
                for (let i = 1; i < pathLength - 1; i++) {
                    const dx = Math.floor(Math.random() * 3) - 1;
                    const dy = Math.floor(Math.random() * 3) - 1;
                    current = { x: current.x + dx, y: current.y + dy };
                    path[i] = { ...current };
                }
                path[pathLength - 1] = { ...end };
                return path;
            default:
                const dimensions = Math.min(this.problemData.dimensions, 1000);
                const ind = new Array(dimensions);
                const range = this.upperBound - this.lowerBound;
                for (let i = 0; i < dimensions; i++) {
                    ind[i] = Math.random() * range + this.lowerBound;
                }
                return ind;
        }
    }

    calculateFitness(individual) {
        if (this.isMultiObjective) {
            return this.calculateMultiObjectiveFitness(individual);
        }
        
        switch (this.problemType) {
            case 'tsp':
                let totalDistance = 0;
                const cities = this.problemData.cities;
                for (let i = 0; i < individual.length; i++) {
                    const cityA = cities[individual[i]];
                    const cityB = cities[individual[(i + 1) % individual.length]];
                    totalDistance += Math.sqrt(
                        Math.pow(cityA.x - cityB.x, 2) + Math.pow(cityA.y - cityB.y, 2)
                    );
                }
                return 1 / totalDistance;
            case 'knapsack':
                return this.calculateKnapsackFitness(individual);
            case 'pathPlanning':
                return this.calculatePathFitness(individual);
            default:
                return -this.evaluateFunction(individual);
        }
    }

    calculateMultiObjectiveFitness(individual) {
        const objectives = [];
        
        if (this.problemType === 'tsp') {
            const cities = this.problemData.cities;
            let totalDistance = 0;
            let totalTime = 0;
            for (let i = 0; i < individual.length; i++) {
                const cityA = cities[individual[i]];
                const cityB = cities[individual[(i + 1) % individual.length]];
                const distance = Math.sqrt(
                    Math.pow(cityA.x - cityB.x, 2) + Math.pow(cityA.y - cityB.y, 2)
                );
                totalDistance += distance;
                totalTime += distance / (cityA.speed || 50);
            }
            objectives.push(-totalDistance);
            objectives.push(-totalTime);
        } else if (this.problemType === 'knapsack') {
            const result = this.calculateKnapsackValues(individual);
            objectives.push(result.value);
            objectives.push(-result.weight);
        } else if (this.problemType === 'pathPlanning') {
            const pathResult = this.calculatePathValues(individual);
            objectives.push(-pathResult.distance);
            objectives.push(-pathResult.collisions);
        } else {
            objectives.push(-this.evaluateFunction(individual));
            objectives.push(-this.evaluateFunction(individual.map(x => x + 1)));
        }
        
        return objectives;
    }

    calculateKnapsackFitness(individual) {
        const { items, capacity } = this.problemData;
        let totalValue = 0;
        let totalWeight = 0;
        
        for (let i = 0; i < individual.length; i++) {
            if (individual[i] === 1) {
                totalValue += items[i].value;
                totalWeight += items[i].weight;
            }
        }
        
        if (totalWeight > capacity) {
            return 0;
        }
        return totalValue;
    }

    calculateKnapsackValues(individual) {
        const { items } = this.problemData;
        let totalValue = 0;
        let totalWeight = 0;
        
        for (let i = 0; i < individual.length; i++) {
            if (individual[i] === 1) {
                totalValue += items[i].value;
                totalWeight += items[i].weight;
            }
        }
        
        return { value: totalValue, weight: totalWeight };
    }

    calculatePathFitness(individual) {
        const result = this.calculatePathValues(individual);
        return 1 / (result.distance + result.collisions * 100 + 1);
    }

    calculatePathValues(individual) {
        const { obstacles, gridSize } = this.problemData;
        let totalDistance = 0;
        let collisions = 0;
        
        for (let i = 0; i < individual.length - 1; i++) {
            const p1 = individual[i];
            const p2 = individual[i + 1];
            totalDistance += Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
        }
        
        for (const point of individual) {
            for (const obs of obstacles || []) {
                if (point.x >= obs.x && point.x < obs.x + obs.width &&
                    point.y >= obs.y && point.y < obs.y + obs.height) {
                    collisions++;
                }
            }
            if (point.x < 0 || point.x >= gridSize || point.y < 0 || point.y >= gridSize) {
                collisions++;
            }
        }
        
        return { distance: totalDistance, collisions };
    }

    evaluateFunction(individual) {
        const funcType = this.problemData.functionType;
        if (funcType === 'sphere') {
            return individual.reduce((sum, x) => sum + x * x, 0);
        } else if (funcType === 'rastrigin') {
            return 10 * individual.length + individual.reduce((sum, x) => 
                sum + (x * x - 10 * Math.cos(2 * Math.PI * x)), 0);
        } else if (funcType === 'ackley') {
            const sum1 = individual.reduce((sum, x) => sum + x * x, 0);
            const sum2 = individual.reduce((sum, x) => sum + Math.cos(2 * Math.PI * x), 0);
            return -20 * Math.exp(-0.2 * Math.sqrt(sum1 / individual.length)) 
                   - Math.exp(sum2 / individual.length) + 20 + Math.E;
        }
        return 0;
    }

    fastNonDominatedSort(population) {
        const fronts = [[]];
        const dominates = new Map();
        const dominatedCount = new Map();
        
        for (let i = 0; i < population.length; i++) {
            dominates.set(i, []);
            dominatedCount.set(i, 0);
            
            for (let j = 0; j < population.length; j++) {
                if (i !== j) {
                    const fitI = this.calculateFitness(population[i]);
                    const fitJ = this.calculateFitness(population[j]);
                    
                    if (this.dominates(fitI, fitJ)) {
                        dominates.get(i).push(j);
                    } else if (this.dominates(fitJ, fitI)) {
                        dominatedCount.set(i, dominatedCount.get(i) + 1);
                    }
                }
            }
            
            if (dominatedCount.get(i) === 0) {
                fronts[0].push(i);
            }
        }
        
        let frontIndex = 0;
        while (fronts[frontIndex].length > 0) {
            const nextFront = [];
            for (const i of fronts[frontIndex]) {
                for (const j of dominates.get(i)) {
                    dominatedCount.set(j, dominatedCount.get(j) - 1);
                    if (dominatedCount.get(j) === 0) {
                        nextFront.push(j);
                    }
                }
            }
            frontIndex++;
            fronts.push(nextFront);
        }
        
        return fronts.filter(f => f.length > 0);
    }

    dominates(fitA, fitB) {
        let better = false;
        for (let i = 0; i < fitA.length; i++) {
            if (fitA[i] < fitB[i]) return false;
            if (fitA[i] > fitB[i]) better = true;
        }
        return better;
    }

    crowdingDistance(population, front) {
        const distances = new Map();
        const objectives = this.calculateFitness(population[0]).length;
        
        for (const idx of front) {
            distances.set(idx, 0);
        }
        
        for (let obj = 0; obj < objectives; obj++) {
            front.sort((a, b) => {
                const fitA = this.calculateFitness(population[a])[obj];
                const fitB = this.calculateFitness(population[b])[obj];
                return fitA - fitB;
            });
            
            distances.set(front[0], Infinity);
            distances.set(front[front.length - 1], Infinity);
            
            const min = this.calculateFitness(population[front[0]])[obj];
            const max = this.calculateFitness(population[front[front.length - 1]])[obj];
            const range = max - min || 1;
            
            for (let i = 1; i < front.length - 1; i++) {
                const prev = this.calculateFitness(population[front[i - 1]])[obj];
                const next = this.calculateFitness(population[front[i + 1]])[obj];
                distances.set(front[i], distances.get(front[i]) + (next - prev) / range);
            }
        }
        
        return distances;
    }

    select() {
        if (this.isMultiObjective) {
            return this.tournamentSelectionMO();
        }
        
        const fitnesses = this.population.map(ind => this.calculateFitness(ind));
        const totalFitness = fitnesses.reduce((a, b) => a + b, 0);
        const rand = Math.random() * totalFitness;
        let cumulative = 0;
        for (let i = 0; i < this.population.length; i++) {
            cumulative += fitnesses[i];
            if (cumulative >= rand) {
                return this.cloneIndividual(this.population[i]);
            }
        }
        return this.cloneIndividual(this.population[0]);
    }

    tournamentSelectionMO() {
        const idx1 = Math.floor(Math.random() * this.population.length);
        const idx2 = Math.floor(Math.random() * this.population.length);
        
        const fronts = this.fastNonDominatedSort(this.population);
        const rank1 = this.getRank(idx1, fronts);
        const rank2 = this.getRank(idx2, fronts);
        
        if (rank1 < rank2) return this.cloneIndividual(this.population[idx1]);
        if (rank2 < rank1) return this.cloneIndividual(this.population[idx2]);
        
        const distances = this.crowdingDistance(this.population, fronts[rank1]);
        if (distances.get(idx1) > distances.get(idx2)) {
            return this.cloneIndividual(this.population[idx1]);
        }
        return this.cloneIndividual(this.population[idx2]);
    }

    getRank(idx, fronts) {
        for (let i = 0; i < fronts.length; i++) {
            if (fronts[i].includes(idx)) return i;
        }
        return fronts.length;
    }

    cloneIndividual(ind) {
        if (Array.isArray(ind)) {
            if (ind.length > 0 && typeof ind[0] === 'object') {
                return ind.map(p => ({ ...p }));
            }
            return [...ind];
        }
        return ind;
    }

    crossover(parent1, parent2) {
        if (Math.random() > this.crossoverRate) {
            return [this.cloneIndividual(parent1), this.cloneIndividual(parent2)];
        }

        switch (this.problemType) {
            case 'tsp':
                return this.crossoverTSP(parent1, parent2);
            case 'knapsack':
                return this.crossoverBinary(parent1, parent2);
            case 'pathPlanning':
                return this.crossoverPath(parent1, parent2);
            default:
                return this.crossoverReal(parent1, parent2);
        }
    }

    crossoverTSP(parent1, parent2) {
        const size = parent1.length;
        const start = Math.floor(Math.random() * size);
        const end = Math.floor(Math.random() * (size - start)) + start;
        
        const child1 = new Array(size).fill(null);
        const child2 = new Array(size).fill(null);
        
        for (let i = start; i <= end; i++) {
            child1[i] = parent1[i];
            child2[i] = parent2[i];
        }
        
        let pos1 = (end + 1) % size;
        let pos2 = (end + 1) % size;
        
        for (let i = 0; i < size; i++) {
            const idx = (end + 1 + i) % size;
            if (!child1.includes(parent2[idx])) {
                child1[pos1] = parent2[idx];
                pos1 = (pos1 + 1) % size;
            }
            if (!child2.includes(parent1[idx])) {
                child2[pos2] = parent1[idx];
                pos2 = (pos2 + 1) % size;
            }
        }
        
        return [child1, child2];
    }

    crossoverBinary(parent1, parent2) {
        const point = Math.floor(Math.random() * parent1.length);
        const child1 = [...parent1.slice(0, point), ...parent2.slice(point)];
        const child2 = [...parent2.slice(0, point), ...parent1.slice(point)];
        return [child1, child2];
    }

    crossoverPath(parent1, parent2) {
        const point = Math.floor(Math.random() * parent1.length);
        const child1 = [...parent1.slice(0, point), ...parent2.slice(point)].map(p => ({ ...p }));
        const child2 = [...parent2.slice(0, point), ...parent1.slice(point)].map(p => ({ ...p }));
        return [child1, child2];
    }

    crossoverReal(parent1, parent2) {
        const alpha = Math.random();
        const child1 = parent1.map((p1, i) => {
            const val = alpha * p1 + (1 - alpha) * parent2[i];
            return Math.max(this.lowerBound, Math.min(this.upperBound, val));
        });
        const child2 = parent2.map((p2, i) => {
            const val = alpha * p2 + (1 - alpha) * parent1[i];
            return Math.max(this.lowerBound, Math.min(this.upperBound, val));
        });
        return [child1, child2];
    }

    mutate(individual) {
        const ind = this.cloneIndividual(individual);
        
        switch (this.problemType) {
            case 'tsp':
                for (let i = 0; i < ind.length; i++) {
                    if (Math.random() < this.mutationRate) {
                        const j = Math.floor(Math.random() * ind.length);
                        [ind[i], ind[j]] = [ind[j], ind[i]];
                    }
                }
                break;
            case 'knapsack':
                for (let i = 0; i < ind.length; i++) {
                    if (Math.random() < this.mutationRate) {
                        ind[i] = ind[i] === 1 ? 0 : 1;
                    }
                }
                break;
            case 'pathPlanning':
                const gridSize = this.problemData.gridSize || 20;
                for (let i = 1; i < ind.length - 1; i++) {
                    if (Math.random() < this.mutationRate) {
                        ind[i].x += Math.floor(Math.random() * 3) - 1;
                        ind[i].y += Math.floor(Math.random() * 3) - 1;
                        ind[i].x = Math.max(0, Math.min(gridSize - 1, ind[i].x));
                        ind[i].y = Math.max(0, Math.min(gridSize - 1, ind[i].y));
                    }
                }
                break;
            default:
                const mutationStrength = (this.upperBound - this.lowerBound) * 0.1;
                for (let i = 0; i < ind.length; i++) {
                    if (Math.random() < this.mutationRate) {
                        ind[i] += (Math.random() - 0.5) * 2 * mutationStrength;
                        ind[i] = Math.max(this.lowerBound, Math.min(this.upperBound, ind[i]));
                    }
                }
        }
        return ind;
    }

    evolve() {
        if (this.isMultiObjective) {
            return this.evolveMO();
        }
        
        const fitnesses = this.population.map(ind => this.calculateFitness(ind));
        const bestIdx = fitnesses.indexOf(Math.max(...fitnesses));
        const bestIndividual = this.cloneIndividual(this.population[bestIdx]);
        
        const newPopulation = [bestIndividual];
        
        while (newPopulation.length < this.populationSize) {
            const parent1 = this.select();
            const parent2 = this.select();
            const [child1, child2] = this.crossover(parent1, parent2);
            newPopulation.push(this.mutate(child1));
            if (newPopulation.length < this.populationSize) {
                newPopulation.push(this.mutate(child2));
            }
        }
        
        this.population = newPopulation;
        this.currentGeneration++;
        
        const newFitnesses = this.population.map(ind => this.calculateFitness(ind));
        const avgFitness = newFitnesses.reduce((a, b) => a + b, 0) / this.populationSize;
        const bestFitness = Math.max(...newFitnesses);
        
        this.fitnessHistory.push(avgFitness);
        this.bestHistory.push(bestFitness);
        
        return {
            generation: this.currentGeneration,
            bestFitness,
            avgFitness,
            bestIndividual: this.population[newFitnesses.indexOf(bestFitness)]
        };
    }

    evolveMO() {
        const combinedPopulation = [...this.population];
        
        while (combinedPopulation.length < this.populationSize * 2) {
            const parent1 = this.select();
            const parent2 = this.select();
            const [child1, child2] = this.crossover(parent1, parent2);
            combinedPopulation.push(this.mutate(child1));
            if (combinedPopulation.length < this.populationSize * 2) {
                combinedPopulation.push(this.mutate(child2));
            }
        }
        
        const fronts = this.fastNonDominatedSort(combinedPopulation);
        const newPopulation = [];
        let frontIndex = 0;
        
        while (frontIndex < fronts.length && 
               newPopulation.length + fronts[frontIndex].length <= this.populationSize) {
            for (const idx of fronts[frontIndex]) {
                newPopulation.push(combinedPopulation[idx]);
            }
            frontIndex++;
        }
        
        if (newPopulation.length < this.populationSize && frontIndex < fronts.length) {
            const distances = this.crowdingDistance(combinedPopulation, fronts[frontIndex]);
            const sortedFront = [...fronts[frontIndex]].sort((a, b) => distances.get(b) - distances.get(a));
            for (let i = 0; newPopulation.length < this.populationSize && i < sortedFront.length; i++) {
                newPopulation.push(combinedPopulation[sortedFront[i]]);
            }
        }
        
        while (newPopulation.length < this.populationSize) {
            newPopulation.push(this.createIndividual());
        }
        
        this.population = newPopulation;
        this.currentGeneration++;
        
        this.paretoFront = fronts.length > 0 ? fronts[0].map(idx => ({
            individual: combinedPopulation[idx],
            objectives: this.calculateFitness(combinedPopulation[idx])
        })) : [];
        
        const firstObjectives = this.paretoFront.length > 0 
            ? this.paretoFront.map(p => p.objectives[0]) 
            : [0];
        const bestFitness = Math.max(...firstObjectives);
        const avgFitness = firstObjectives.reduce((a, b) => a + b, 0) / firstObjectives.length;
        
        this.fitnessHistory.push(avgFitness);
        this.bestHistory.push(bestFitness);
        
        return {
            generation: this.currentGeneration,
            bestFitness,
            avgFitness,
            bestIndividual: this.paretoFront.length > 0 ? this.paretoFront[0].individual : this.population[0],
            paretoFront: this.paretoFront
        };
    }

    getBestSolution() {
        if (this.isMultiObjective) {
            return this.paretoFront;
        }
        
        const fitnesses = this.population.map(ind => this.calculateFitness(ind));
        const bestIdx = fitnesses.indexOf(Math.max(...fitnesses));
        return {
            individual: this.population[bestIdx],
            fitness: fitnesses[bestIdx]
        };
    }
}

class ProblemLibrary {
    static getKnapsackProblems() {
        return {
            small: {
                name: '小型背包问题',
                capacity: 50,
                items: [
                    { weight: 10, value: 60 },
                    { weight: 20, value: 100 },
                    { weight: 30, value: 120 },
                    { weight: 15, value: 70 },
                    { weight: 25, value: 90 }
                ]
            },
            medium: {
                name: '中型背包问题',
                capacity: 100,
                items: Array.from({ length: 15 }, (_, i) => ({
                    weight: Math.floor(Math.random() * 20) + 5,
                    value: Math.floor(Math.random() * 100) + 20
                }))
            },
            large: {
                name: '大型背包问题',
                capacity: 200,
                items: Array.from({ length: 30 }, (_, i) => ({
                    weight: Math.floor(Math.random() * 30) + 5,
                    value: Math.floor(Math.random() * 150) + 30
                }))
            }
        };
    }

    static getPathProblems() {
        return {
            simple: {
                name: '简单路径规划',
                start: { x: 0, y: 0 },
                end: { x: 19, y: 19 },
                gridSize: 20,
                pathLength: 25,
                obstacles: [
                    { x: 8, y: 8, width: 4, height: 4 }
                ]
            },
            maze: {
                name: '迷宫路径规划',
                start: { x: 0, y: 0 },
                end: { x: 19, y: 19 },
                gridSize: 20,
                pathLength: 30,
                obstacles: [
                    { x: 5, y: 0, width: 2, height: 10 },
                    { x: 12, y: 8, width: 2, height: 12 },
                    { x: 0, y: 15, width: 10, height: 2 }
                ]
            },
            complex: {
                name: '复杂路径规划',
                start: { x: 0, y: 0 },
                end: { x: 24, y: 24 },
                gridSize: 25,
                pathLength: 40,
                obstacles: Array.from({ length: 8 }, () => ({
                    x: Math.floor(Math.random() * 20),
                    y: Math.floor(Math.random() * 20),
                    width: Math.floor(Math.random() * 3) + 2,
                    height: Math.floor(Math.random() * 3) + 2
                }))
            }
        };
    }

    static getTSPProblems() {
        return {
            eil51: {
                name: 'EIL51 基准问题',
                cityCount: 51
            },
            berlin52: {
                name: 'Berlin52 基准问题',
                cityCount: 52
            }
        };
    }
}

class TSPSolver {
    static generateCities(count, width, height) {
        const cities = [];
        for (let i = 0; i < count; i++) {
            cities.push({
                x: Math.random() * (width - 40) + 20,
                y: Math.random() * (height - 40) + 20,
                speed: Math.random() * 30 + 40
            });
        }
        return cities;
    }

    static calculateTotalDistance(route, cities) {
        let totalDistance = 0;
        for (let i = 0; i < route.length; i++) {
            const cityA = cities[route[i]];
            const cityB = cities[route[(i + 1) % route.length]];
            totalDistance += Math.sqrt(
                Math.pow(cityA.x - cityB.x, 2) + Math.pow(cityA.y - cityB.y, 2)
            );
        }
        return totalDistance;
    }
}

class ResultExporter {
    static toJSON(result) {
        return JSON.stringify(result, null, 2);
    }

    static toCSV(result) {
        if (!result.results || !result.results.bestHistory) {
            return 'No data available';
        }
        
        const headers = ['Generation', 'Best Fitness', 'Average Fitness'];
        const rows = result.results.bestHistory.map((best, i) => [
            i + 1,
            best,
            result.results.fitnessHistory[i]
        ]);
        
        return [headers, ...rows].map(row => row.join(',')).join('\n');
    }

    static download(data, filename, type) {
        const blob = new Blob([data], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}
