document.addEventListener('DOMContentLoaded', () => {
    const cardGrid = document.getElementById('cardGrid');
    const tableView = document.getElementById('tableView');
    const tableBody = document.getElementById('tableBody');
    const searchInput = document.getElementById('searchInput');
    const typeFilter = document.getElementById('typeFilter');
    const rarityFilter = document.getElementById('rarityFilter');
    const tierFilter = document.getElementById('tierFilter');
    const itemCountDisplay = document.getElementById('itemCount');
    
    const gridBtn = document.getElementById('gridBtn');
    const listBtn = document.getElementById('listBtn');
    const compactBtn = document.getElementById('compactBtn');

    // Navigation Elements
    const navDatabase = document.getElementById('navDatabase');
    const navSimulator = document.getElementById('navSimulator');
    const databaseSection = document.getElementById('databaseSection');
    const simulatorSection = document.getElementById('simulatorSection');

    // Simulator Elements
    const handTypeSelector = document.getElementById('handTypeSelector');
    const handLevelInput = document.getElementById('handLevelInput');
    const jokerSlots = document.getElementById('jokerSlots');
    const playedSlots = document.getElementById('playedSlots');
    const handSlots = document.getElementById('handSlots');
    const totalScoreDisplay = document.getElementById('totalScore');
    const chipsDisplay = document.querySelector('.visual-score .chips');
    const multDisplay = document.querySelector('.visual-score .mult');

    let allData = [];
    let currentView = 'grid'; // grid, table
    let isCompact = false;

    // Ordem de importância dos Tiers
    const tierOrder = { 'S': 1, 'A': 2, 'B': 3, 'C': 4, 'D': 5 };

    // Função para renderizar os cards
    function renderCards(data) {
        cardGrid.innerHTML = '';
        
        if (data.length === 0) {
            cardGrid.innerHTML = '<div class="no-results">Nenhum item encontrado com esses filtros.</div>';
            return;
        }

        data.forEach((item, index) => {
            const card = document.createElement('div');
            card.className = `joker-card rarity-${item.rarity.toLowerCase()}`;
            // Staggered animation delay
            card.style.animationDelay = `${Math.min(index * 0.05, 0.5)}s`;
            
            const tierClass = item.tier ? `tier-${item.tier.toLowerCase()}` : '';
            
            card.innerHTML = `
                <div class="card-header">
                    <div class="card-title">${item.name}</div>
                    ${item.tier ? `<div class="tier-badge ${tierClass}">${item.tier}</div>` : ''}
                </div>
                <div class="rarity-badge rarity-${item.rarity.toLowerCase()}">${item.rarity}</div>
                <div class="badge-category type-${item.type.toLowerCase()}">${item.type}</div>
                <div class="card-effect">${item.effect}</div>
                <div class="card-type">ID: ${item.id}</div>
            `;
            
            cardGrid.appendChild(card);
        });
    }

    // Função para renderizar a tabela
    function renderTable(data) {
        tableBody.innerHTML = '';
        
        if (data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center">Nenhum item encontrado.</td></tr>';
            return;
        }

        data.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${item.name}</strong></td>
                <td><span class="badge-category type-${item.type.toLowerCase()}">${item.type}</span></td>
                <td><span class="rarity-${item.rarity.toLowerCase()}">${item.rarity}</span></td>
                <td><div class="tier-badge tier-${item.tier?.toLowerCase()}">${item.tier || '-'}</div></td>
                <td>${item.effect}</td>
            `;
            tableBody.appendChild(tr);
        });
    }

    // Função de filtragem e ordenação
    function filterData() {
        const searchTerm = searchInput.value.toLowerCase();
        const typeValue = typeFilter.value;
        const rarityValue = rarityFilter.value;
        const tierValue = tierFilter.value;

        let filtered = allData.filter(item => {
            const matchesSearch = item.name.toLowerCase().includes(searchTerm) || 
                                 item.effect.toLowerCase().includes(searchTerm);
            const matchesType = typeValue === 'all' || item.type === typeValue;
            const matchesRarity = rarityValue === 'all' || item.rarity === rarityValue;
            const matchesTier = tierValue === 'all' || item.tier === tierValue;

            return matchesSearch && matchesType && matchesRarity && matchesTier;
        });
        
        // Atualizar contador
        itemCountDisplay.innerHTML = `Exibindo ${filtered.length} de ${allData.length} itens`;

        // Ordenação por Tier (S no topo)
        filtered.sort((a, b) => {
            const orderA = tierOrder[a.tier] || 99;
            const orderB = tierOrder[b.tier] || 99;
            if (orderA !== orderB) return orderA - orderB;
            return a.name.localeCompare(b.name); // Ordenação alfabética secundária
        });

        if (currentView === 'grid') {
            renderCards(filtered);
            cardGrid.classList.remove('hidden');
            tableView.classList.add('hidden');
        } else {
            renderTable(filtered);
            cardGrid.classList.add('hidden');
            tableView.classList.remove('hidden');
        }
    }

    // Gerenciamento de Visualização
    gridBtn.addEventListener('click', () => {
        currentView = 'grid';
        gridBtn.classList.add('active');
        listBtn.classList.remove('active');
        filterData();
    });

    listBtn.addEventListener('click', () => {
        currentView = 'table';
        listBtn.classList.add('active');
        gridBtn.classList.remove('active');
        filterData();
    });

    compactBtn.addEventListener('click', () => {
        isCompact = !isCompact;
        compactBtn.classList.toggle('active');
        cardGrid.classList.toggle('compact');
    });

    // Inicialização
    if (typeof balatroData !== 'undefined') {
        allData = balatroData;
        filterData();
    } else {
        cardGrid.innerHTML = '<div class="error">Erro ao carregar data.js. Verifique o console.</div>';
    }

    // Listeners de filtro
    searchInput.addEventListener('input', filterData);
    typeFilter.addEventListener('change', filterData);
    rarityFilter.addEventListener('change', filterData);
    tierFilter.addEventListener('change', filterData);

    // ==========================================
    // SIMULATOR LOGIC
    // ==========================================

    let simulatorState = {
        handType: "High Card",
        level: 1,
        jokers: [],
        playedCards: [],
        handCards: []
    };

    function initSimulator() {
        // Populate Hand Types
        handTypeSelector.innerHTML = '';
        Object.keys(HAND_TYPES).forEach(type => {
            const option = document.createElement('option');
            option.value = type;
            option.textContent = type;
            handTypeSelector.appendChild(option);
        });

        // Event Listeners
        handTypeSelector.addEventListener('change', () => {
            simulatorState.handType = handTypeSelector.value;
            updateScore();
        });

        handLevelInput.addEventListener('input', () => {
            simulatorState.level = parseInt(handLevelInput.value) || 1;
            updateScore();
        });

        updateScore();
        renderSlots();
    }

    function renderSlots() {
        // Fill Joker slots
        jokerSlots.innerHTML = '';
        for (let i = 0; i < 8; i++) {
            const slot = createSlot(i, 'joker');
            if (simulatorState.jokers[i]) {
                slot.appendChild(createItemNode(simulatorState.jokers[i], 'joker', i));
            }
            jokerSlots.appendChild(slot);
        }

        // Played Cards
        playedSlots.innerHTML = '';
        for (let i = 0; i < 5; i++) {
            const slot = createSlot(i, 'played');
            if (simulatorState.playedCards[i]) {
                slot.appendChild(createItemNode(simulatorState.playedCards[i], 'played', i));
            }
            playedSlots.appendChild(slot);
        }

        // Hand Cards
        handSlots.innerHTML = '';
        for (let i = 0; i < 8; i++) {
            const slot = createSlot(i, 'hand');
            if (simulatorState.handCards[i]) {
                slot.appendChild(createItemNode(simulatorState.handCards[i], 'hand', i));
            }
            handSlots.appendChild(slot);
        }
    }

    function createItemNode(data, type, index) {
        const node = document.createElement('div');
        node.className = `item-node edition-${(data.edition || 'none').toLowerCase()}`;
        node.draggable = true;
        
        const remove = document.createElement('div');
        remove.className = 'remove-node';
        remove.textContent = '×';
        remove.onclick = (e) => {
            e.stopPropagation();
            removeItem(type, index);
        };
        node.appendChild(remove);

        const title = document.createElement('div');
        title.className = 'node-title';
        title.textContent = data.name || `${data.rank} de ${data.suit}`;
        node.appendChild(title);

        const controls = document.createElement('div');
        controls.className = 'node-controls';

        // Edition Dropdown (All items)
        const editSelect = document.createElement('select');
        editSelect.className = 'node-select';
        Object.keys(EDITIONS).forEach(ed => {
            const opt = document.createElement('option');
            opt.value = ed;
            opt.textContent = EDITIONS[ed].name;
            if (data.edition === ed) opt.selected = true;
            editSelect.appendChild(opt);
        });
        editSelect.onchange = (e) => {
            data.edition = e.target.value;
            node.className = `item-node edition-${data.edition.toLowerCase()}`;
            updateScore();
        };
        controls.appendChild(editSelect);

        // Card specific controls
        if (type !== 'joker') {
            // Enhancement
            const enhSelect = document.createElement('select');
            enhSelect.className = 'node-select';
            Object.keys(ENHANCEMENTS).forEach(en => {
                const opt = document.createElement('option');
                opt.value = en;
                opt.textContent = ENHANCEMENTS[en].name;
                if (data.enhancement === en) opt.selected = true;
                enhSelect.appendChild(opt);
            });
            enhSelect.onchange = (e) => {
                data.enhancement = e.target.value;
                updateScore();
            };
            controls.appendChild(enhSelect);

            // Seal
            const sealSelect = document.createElement('select');
            sealSelect.className = 'node-select';
            Object.keys(SEALS).forEach(s => {
                const opt = document.createElement('option');
                opt.value = s;
                opt.textContent = SEALS[s].name;
                if (data.seal === s) opt.selected = true;
                sealSelect.appendChild(opt);
            });
            sealSelect.onchange = (e) => {
                data.seal = e.target.value;
                updateScore();
            };
            controls.appendChild(sealSelect);
        } else {
            // Joker Scaling Value Input
            // Only show for jokers that have 'Mult', 'Chips', or 'X' and look like they scale
            if (data.effect.includes('+') || data.effect.includes('X')) {
                const scalarInput = document.createElement('input');
                scalarInput.type = 'number';
                scalarInput.className = 'node-input';
                scalarInput.placeholder = 'Valor';
                scalarInput.value = data.scalarValue || '';
                scalarInput.oninput = (e) => {
                    data.scalarValue = parseFloat(e.target.value) || 0;
                    updateScore();
                };
                controls.appendChild(scalarInput);
            }
        }

        node.appendChild(controls);

        node.addEventListener('dragstart', e => {
            e.dataTransfer.setData('application/json', JSON.stringify({ type, index, data }));
            node.classList.add('dragging');
        });

        node.addEventListener('dragend', () => {
            node.classList.remove('dragging');
        });

        return node;
    }

    function updateScore() {
        const finalScore = calculateFullScore(simulatorState);
        
        // Update visual indicators for components
        const base = calculateBase(simulatorState.handType, simulatorState.level);
        chipsDisplay.textContent = base.chips.toLocaleString('pt-BR');
        multDisplay.textContent = base.mult.toLocaleString('pt-BR');
        
        totalScoreDisplay.textContent = `Total: ${formatScore(finalScore)}`;

        // Dynamic visual effects based on score
        const visualScore = document.getElementById('visualScore');
        visualScore.classList.remove('score-low', 'score-medium', 'score-high', 'score-massive');
        totalScoreDisplay.classList.remove('burn');

        if (finalScore < 1000) {
            visualScore.classList.add('score-low');
        } else if (finalScore < 100000) {
            visualScore.classList.add('score-medium');
        } else if (finalScore < 10000000) {
            visualScore.classList.add('score-high');
        } else {
            visualScore.classList.add('score-massive');
            totalScoreDisplay.classList.add('burn');
        }
    }

    function removeItem(type, index) {
        if (type === 'joker') simulatorState.jokers.splice(index, 1);
        else if (type === 'played') simulatorState.playedCards.splice(index, 1);
        else if (type === 'hand') simulatorState.handCards.splice(index, 1);
        
        renderSlots();
        updateScore();
    }

    function createSlot(index, type) {
        const slot = document.createElement('div');
        slot.className = 'slot';
        slot.dataset.index = index;
        slot.dataset.type = type;

        slot.addEventListener('dragover', e => {
            e.preventDefault();
            slot.classList.add('drag-over');
        });

        slot.addEventListener('dragleave', () => {
            slot.classList.remove('drag-over');
        });

        slot.addEventListener('drop', e => {
            e.preventDefault();
            slot.classList.remove('drag-over');
            try {
                const data = JSON.parse(e.dataTransfer.getData('application/json'));
                handleDrop(data, type, index);
            } catch (err) {
                console.error("Erro no drop:", err);
            }
        });

        return slot;
    }

    function handleDrop(sourceData, targetType, targetIndex) {
        const { type: sourceType, index: sourceIndex, data } = sourceData;

        if (sourceType === targetType) {
            // Reorder within the same list
            const list = getListByType(targetType);
            const item = list.splice(sourceIndex, 1)[0];
            list.splice(targetIndex, 0, item);
        } else {
            // Move between lists (e.g., played to hand)
            const sourceList = getListByType(sourceType);
            const targetList = getListByType(targetType);
            const item = sourceList.splice(sourceIndex, 1)[0];
            targetList.splice(targetIndex, 0, item);
        }

        renderSlots();
        updateScore();
    }

    function getListByType(type) {
        if (type === 'joker') return simulatorState.jokers;
        if (type === 'played') return simulatorState.playedCards;
        if (type === 'hand') return simulatorState.handCards;
    }

    // Modal Elements
    const selectionModal = document.getElementById('selectionModal');
    const modalGrid = document.getElementById('modalGrid');
    const modalSearch = document.getElementById('modalSearch');
    const closeModal = document.getElementById('closeModal');

    let activeSelectorType = null;

    function openSelector(type) {
        activeSelectorType = type;
        selectionModal.classList.remove('hidden');
        document.getElementById('modalTitle').textContent = `Selecionar ${type === 'joker' ? 'Curinga' : 'Carta'}`;
        renderModalItems();
    }

    function renderModalItems() {
        const searchTerm = modalSearch.value.toLowerCase();
        modalGrid.innerHTML = '';

        let items = [];
        if (activeSelectorType === 'joker') {
            items = allData.filter(d => d.type === 'Joker');
        } else {
            // For cards, we could have a pre-defined list or just basic ranks/suits
            // For now, let's use a standard list of ranks and suits
            const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valete', 'Dama', 'Rei', 'Ás'];
            const suits = ['Copas', 'Ouros', 'Espadas', 'Paus'];
            
            ranks.forEach(rank => {
                suits.forEach(suit => {
                    items.push({ name: `${rank} de ${suit}`, rank, suit, type: 'Card' });
                });
            });
        }

        items.filter(item => item.name.toLowerCase().includes(searchTerm))
             .forEach(item => {
                const div = document.createElement('div');
                div.className = 'modal-item';
                div.innerHTML = `<strong>${item.name}</strong><br><small>${item.effect || ''}</small>`;
                div.onclick = () => {
                    addItemToSimulator(item);
                    selectionModal.classList.add('hidden');
                };
                modalGrid.appendChild(div);
             });
    }

    function addItemToSimulator(item) {
        if (activeSelectorType === 'joker') {
            if (simulatorState.jokers.length < 8) simulatorState.jokers.push({...item});
        } else if (activeSelectorType === 'played') {
            if (simulatorState.playedCards.length < 5) simulatorState.playedCards.push({...item});
        } else if (activeSelectorType === 'hand') {
            if (simulatorState.handCards.length < 8) simulatorState.handCards.push({...item});
        }
        renderSlots();
        updateScore();
    }

    closeModal.onclick = () => selectionModal.classList.add('hidden');
    modalSearch.oninput = renderModalItems;

    // Add Buttons logic
    document.getElementById('addJokerBtn').addEventListener('click', () => openSelector('joker'));
    document.getElementById('addPlayedBtn').addEventListener('click', () => openSelector('played'));
    document.getElementById('addHandBtn').addEventListener('click', () => openSelector('hand'));

    // Navigation logic
    navDatabase.addEventListener('click', () => {
        navDatabase.classList.add('active');
        navSimulator.classList.remove('active');
        databaseSection.classList.remove('hidden');
        simulatorSection.classList.add('hidden');
    });

    navSimulator.addEventListener('click', () => {
        navSimulator.classList.add('active');
        navDatabase.classList.remove('active');
        simulatorSection.classList.remove('hidden');
        databaseSection.classList.add('hidden');
        initSimulator();
    });
});
