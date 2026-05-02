const HAND_TYPES = {
    "High Card": { chips: 5, mult: 1, l_chips: 10, l_mult: 1 },
    "Pair": { chips: 10, mult: 2, l_chips: 15, l_mult: 1 },
    "Two Pair": { chips: 20, mult: 2, l_chips: 20, l_mult: 1 },
    "Three of a Kind": { chips: 30, mult: 3, l_chips: 20, l_mult: 2 },
    "Straight": { chips: 30, mult: 4, l_chips: 30, l_mult: 3 },
    "Flush": { chips: 35, mult: 4, l_chips: 15, l_mult: 2 },
    "Full House": { chips: 40, mult: 4, l_chips: 40, l_mult: 4 },
    "Four of a Kind": { chips: 60, mult: 7, l_chips: 30, l_mult: 3 },
    "Straight Flush": { chips: 100, mult: 8, l_chips: 40, l_mult: 4 },
    "Five of a Kind": { chips: 120, mult: 12, l_chips: 35, l_mult: 3 },
    "Flush House": { chips: 140, mult: 14, l_chips: 40, l_mult: 4 },
    "Flush Five": { chips: 160, mult: 16, l_chips: 40, l_mult: 4 }
};

const ENHANCEMENTS = {
    "none": { name: "Nenhum", chips: 0, mult: 0, x_mult: 1 },
    "bonus": { name: "Bônus", chips: 30, mult: 0, x_mult: 1 },
    "mult": { name: "Mult", chips: 0, mult: 4, x_mult: 1 },
    "wild": { name: "Selvagem", chips: 0, mult: 0, x_mult: 1 },
    "glass": { name: "Vidro", chips: 0, mult: 0, x_mult: 2 },
    "steel": { name: "Aço", chips: 0, mult: 0, x_mult: 1.5, in_hand: true },
    "stone": { name: "Pedra", chips: 50, mult: 0, x_mult: 1 },
    "gold": { name: "Ouro", chips: 0, mult: 0, x_mult: 1 } // Gain $3
};

const EDITIONS = {
    "none": { name: "Nenhuma", chips: 0, mult: 0, x_mult: 1 },
    "foil": { name: "Foil", chips: 50, mult: 0, x_mult: 1 },
    "holographic": { name: "Holográfica", chips: 0, mult: 10, x_mult: 1 },
    "polychrome": { name: "Policromática", chips: 0, mult: 0, x_mult: 1.5 },
    "negative": { name: "Negativa", chips: 0, mult: 0, x_mult: 1 } // +1 slot
};

const SEALS = {
    "none": { name: "Nenhum" },
    "red": { name: "Vermelho" }, // Retrigger
    "purple": { name: "Roxo" }, // Tarot on discard
    "blue": { name: "Azul" }, // Planet on end of round
    "gold": { name: "Dourado" } // $3 on scoring
};

// Math utility for Balatro
function formatScore(value) {
    if (value >= 100000000000) {
        return value.toExponential(2).replace('e+', 'e');
    }
    return Math.floor(value).toLocaleString('pt-BR');
}

function calculateBase(handType, level) {
    const base = HAND_TYPES[handType];
    const chips = base.chips + (level - 1) * base.l_chips;
    const mult = base.mult + (level - 1) * base.l_mult;
    return { chips, mult };
}

// Full Balatro Score Engine
function calculateFullScore(state) {
    let chips = 0;
    let mult = 0;
    
    // 1. BASE HAND
    const base = calculateBase(state.handType, state.level);
    chips = base.chips;
    mult = base.mult;

    // 2. SCORING CARDS (Na mesa)
    state.playedCards.forEach(card => {
        const triggers = card.seal === 'red' ? 2 : 1;
        for (let i = 0; i < triggers; i++) {
            // Rank chips
            chips += getRankChips(card.rank);
            
            // Enhancement
            const enh = ENHANCEMENTS[card.enhancement || 'none'];
            chips += (enh.chips || 0);
            mult += (enh.mult || 0);
            mult *= (enh.x_mult || 1);

            // Edition
            const edit = EDITIONS[card.edition || 'none'];
            chips += (edit.chips || 0);
            mult += (edit.mult || 0);
            mult *= (edit.x_mult || 1);

            // Global scoring-card Jokers
            state.jokers.forEach(joker => {
                const buff = triggerJokerOnScoring(joker, card);
                chips += buff.chips;
                mult += buff.mult;
                mult *= buff.x_mult;
            });
        }
    });

    // 3. HAND CARDS (Não jogadas)
    state.handCards.forEach(card => {
        const triggers = card.seal === 'red' ? 2 : 1;
        const retriggerFromMime = state.jokers.find(j => j.id === 'joker_mime') ? 1 : 0;
        
        for (let i = 0; i < (triggers + retriggerFromMime); i++) {
            const enh = ENHANCEMENTS[card.enhancement || 'none'];
            if (enh.in_hand) {
                chips += (enh.chips || 0);
                mult += (enh.mult || 0);
                mult *= (enh.x_mult || 1);
            }

            state.jokers.forEach(joker => {
                const buff = triggerJokerInHand(joker, card);
                chips += buff.chips;
                mult += buff.mult;
                mult *= buff.x_mult;
            });
        }
    });

    // 4. JOKERS (Global/Direct buffs)
    const effectiveJokers = getEffectiveJokers(state.jokers);
    effectiveJokers.forEach(joker => {
        const buff = triggerJokerGlobal(joker, state.handType);
        chips += buff.chips;
        mult += buff.mult;
        mult *= buff.x_mult;

        const edit = EDITIONS[joker.edition || 'none'];
        chips += (edit.chips || 0);
        mult += (edit.mult || 0);
        mult *= (edit.x_mult || 1);
    });

    return chips * mult;
}

function getRankChips(rank) {
    const values = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'Valete': 10, 'Dama': 10, 'Rei': 10, 'Ás': 11 };
    return values[rank] || 0;
}

function triggerJokerOnScoring(joker, card) {
    let buff = { chips: 0, mult: 0, x_mult: 1 };
    
    // Odd Todd
    if (joker.id === 'joker_odd_todd' && [3,5,7,9,11].includes(getRankChips(card.rank))) buff.chips += 31;
    
    // Even Steven
    const evenRanks = ['2', '4', '6', '8', '10'];
    if (joker.id === 'joker_even_steven' && evenRanks.includes(card.rank)) buff.mult += 4;

    // Scholar (Aces)
    if (joker.id === 'joker_scholar' && card.rank === 'Ás') {
        buff.chips += 20;
        buff.mult += 4;
    }

    // Smiley Face (Face cards)
    const faceCards = ['Valete', 'Dama', 'Rei'];
    if (joker.id === 'joker_smiley_face' && faceCards.includes(card.rank)) buff.mult += 5;

    // Walkie Talkie (10s and 4s)
    if (joker.id === 'joker_walkie_talkie' && (card.rank === '10' || card.rank === '4')) {
        buff.chips += 10;
        buff.mult += 4;
    }

    // Photograph (First face card - simplified to all face cards for now or logic needed)
    if (joker.id === 'joker_photograph' && faceCards.includes(card.rank)) buff.x_mult *= 2;

    return buff;
}

function triggerJokerInHand(joker, card) {
    let buff = { chips: 0, mult: 0, x_mult: 1 };
    if (joker.id === 'joker_baron' && card.rank === 'Rei') buff.x_mult *= 1.5;
    if (joker.id === 'joker_shoot_the_moon' && card.rank === 'Dama') buff.mult += 13;
    return buff;
}

function triggerJokerGlobal(joker, handType) {
    let buff = { chips: 0, mult: 0, x_mult: 1 };
    
    // Priority: Scalar Value (Manual Input)
    if (joker.scalarValue) {
        if (joker.effect.includes('Mult') && !joker.effect.includes('X')) buff.mult = parseFloat(joker.scalarValue) || 0;
        if (joker.effect.includes('Chips')) buff.chips = parseFloat(joker.scalarValue) || 0;
        if (joker.effect.includes('X')) buff.x_mult = parseFloat(joker.scalarValue) || 1;
        return buff;
    }

    // Hand-Type dependent Jokers (Mult)
    if (joker.id === 'joker_jolly_joker' && handType.includes('Pair')) buff.mult = 8;
    if (joker.id === 'joker_zany_joker' && handType.includes('Three of a Kind')) buff.mult = 12;
    if (joker.id === 'joker_mad_joker' && handType.includes('Two Pair')) buff.mult = 10;
    if (joker.id === 'joker_crazy_joker' && handType.includes('Straight')) buff.mult = 12;
    if (joker.id === 'joker_droll_joker' && handType.includes('Flush')) buff.mult = 10;

    // Hand-Type dependent Jokers (X Mult - The Trilogy)
    if (joker.id === 'joker_the_duo' && handType.includes('Pair')) buff.x_mult = 2;
    if (joker.id === 'joker_the_trio' && handType.includes('Three of a Kind')) buff.x_mult = 3;
    if (joker.id === 'joker_the_family' && handType.includes('Four of a Kind')) buff.x_mult = 4;
    if (joker.id === 'joker_the_order' && handType.includes('Straight')) buff.x_mult = 3;
    if (joker.id === 'joker_the_tribe' && handType.includes('Flush')) buff.x_mult = 2;

    // Static Buffs
    if (joker.id === 'joker_joker') buff.mult = 4;
    if (joker.id === 'joker_gros_michel') buff.mult = 15;
    if (joker.id === 'joker_sly_joker' && handType.includes('Pair')) buff.chips = 50;
    if (joker.id === 'joker_wily_joker' && handType.includes('Three of a Kind')) buff.chips = 100;
    if (joker.id === 'joker_clever_joker' && handType.includes('Two Pair')) buff.chips = 80;
    if (joker.id === 'joker_devious_joker' && handType.includes('Straight')) buff.chips = 100;
    if (joker.id === 'joker_crafty_joker' && handType.includes('Flush')) buff.chips = 80;

    return buff;
}

function getEffectiveJokers(jokers) {
    let effective = [];
    jokers.forEach((joker, index) => {
        if (joker.id === 'joker_blueprint') {
            const rightJoker = jokers[index + 1];
            if (rightJoker && !['joker_blueprint', 'joker_brainstorm'].includes(rightJoker.id)) {
                effective.push({...rightJoker, isCopy: true, edition: joker.edition}); 
            }
        } else if (joker.id === 'joker_brainstorm') {
            const leftJoker = jokers[0];
            if (leftJoker && index !== 0 && !['joker_blueprint', 'joker_brainstorm'].includes(leftJoker.id)) {
                effective.push({...leftJoker, isCopy: true, edition: joker.edition});
            }
        } else {
            effective.push(joker);
        }
    });
    return effective;
}
