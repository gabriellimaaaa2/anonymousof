const fs = require('fs');
const path = require('path');

class HintGenerator {
    constructor() {
        this.names = require('../../data/names.json');
        this.cities = require('../../data/cities_by_state.json');
        
        this.positiveWords = ['obrigado', 'obrigada', 'legal', 'incrível', 'amo', 'adoro', 'perfeito', 'maravilhoso', 'feliz', 'alegre'];
        this.negativeWords = ['odeio', 'detesto', 'ruim', 'péssimo', 'horrível', 'triste', 'chato', 'irritante', 'raiva'];
        this.neutralWords = ['talvez', 'acho', 'penso', 'normal', 'ok', 'bem', 'assim'];
    }

    generateHint(messageContent) {
        // Escolher nome aleatório
        const gender = Math.random() > 0.5 ? 'male' : 'female';
        const firstName = this.getRandomName(gender);
        
        // Escolher estado e cidade aleatórios
        const states = Object.keys(this.cities);
        const state = states[Math.floor(Math.random() * states.length)];
        const citiesInState = this.cities[state];
        const city = citiesInState[Math.floor(Math.random() * citiesInState.length)];
        
        // Analisar sentimento da mensagem
        const sentiment = this.analyzeSentiment(messageContent);
        
        // Gerar probabilidade entre 60-90%
        const probability = Math.floor(Math.random() * 31) + 60; // 60-90
        
        return {
            firstName,
            state,
            city,
            sentiment,
            probability
        };
    }

    getRandomName(gender) {
        const nameList = this.names[gender];
        return nameList[Math.floor(Math.random() * nameList.length)];
    }

    analyzeSentiment(text) {
        const lowerText = text.toLowerCase();
        
        let positiveCount = 0;
        let negativeCount = 0;
        
        this.positiveWords.forEach(word => {
            if (lowerText.includes(word)) positiveCount++;
        });
        
        this.negativeWords.forEach(word => {
            if (lowerText.includes(word)) negativeCount++;
        });
        
        if (positiveCount > negativeCount) {
            return 'Positivo';
        } else if (negativeCount > positiveCount) {
            return 'Negativo';
        } else {
            return 'Neutro';
        }
    }
}

module.exports = new HintGenerator();
