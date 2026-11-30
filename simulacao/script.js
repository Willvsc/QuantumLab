
'use strict';

// ==========================================
// QUANTUMLAB
// Laboratório de Computação Quântica
// ==========================================


// ==========================================
// 01 — NÚMEROS COMPLEXOS
// ==========================================

const C = (re = 0, im = 0) => ({ re, im });

const add = (a, b) => C(
    a.re + b.re,
    a.im + b.im
);

const mul = (a, b) => C(
    a.re * b.re - a.im * b.im,
    a.re * b.im + a.im * b.re
);

const conj = a => C(a.re, -a.im);

const abs2 = a => a.re * a.re + a.im * a.im;

const clean = x => Math.abs(x) < 1e-10 ? 0 : x;

const num = x => Number(clean(x).toFixed(6)).toString();

const fmt = a => {
    const sign = a.im < -1e-10 ? '−' : '+';

    return `${num(a.re)} ${sign} ${num(Math.abs(a.im))}i`;
};

const pct = p => `${Number((100 * p).toFixed(4))}%`;


// ==========================================
// 02 — ÁLGEBRA LINEAR
// ==========================================

const matrix = rows => rows.map(
    r => r.map(
        x => typeof x === 'number' ? C(x) : x
    )
);

// Multiplicação de matriz por vetor

const apply = (m, v) => m.map(
    r => r.reduce(
        (s, a, i) => add(s, mul(a, v[i])),
        C()
    )
);

// Produto tensorial

const tensor = (a, b) => a.flatMap(
    r => b.map(
        s => r.flatMap(
            x => s.map(y => mul(x, y))
        )
    )
);

// Estados da base computacional

const basis = (n, k = 0) => Array.from(
    { length: n },
    (_, i) => C(+(i === k))
);

// Regra de Born

const probs = v => v.map(abs2);

// Normalização

const norm = v => probs(v).reduce(
    (a, b) => a + b,
    0
);

// Medição probabilística

function sample(v, random = Math.random) {

    let r = random() * norm(v);

    for (let i = 0; i < v.length; i++) {

        r -= abs2(v[i]);

        if (r < 0) {
            return i;
        }
    }

    return v.findLastIndex(a => abs2(a) > 0);
}

// Representação de estados quânticos

const ket = (i, n) => {
    return `|${i.toString(2).padStart(Math.log2(n), '0')}⟩`;
};

const vector = v => {

    return '|ψ⟩ = ' + v.map(
        (a, i) => `(${fmt(a)})${ket(i, v.length)}`
    ).join(' + ');
};


// ==========================================
// 03 — OPERADORES E PORTAS QUÂNTICAS
// ==========================================

const h = Math.SQRT1_2;

const G = {

    // Hadamard
    H: matrix([
        [h, h],
        [h, -h]
    ]),

    // Pauli-X
    X: matrix([
        [0, 1],
        [1, 0]
    ]),

    // Pauli-Y
    Y: matrix([
        [0, C(0, -1)],
        [C(0, 1), 0]
    ]),

    // Pauli-Z
    Z: matrix([
        [1, 0],
        [0, -1]
    ]),

    // Porta de fase S
    S: matrix([
        [1, 0],
        [0, C(0, 1)]
    ]),

    // Porta de fase T
    T: matrix([
        [1, 0],
        [0, C(h, h)]
    ]),

    // Identidade
    I: matrix([
        [1, 0],
        [0, 1]
    ])

};

// Porta controlada CNOT

const CNOT = matrix([
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 0, 1],
    [0, 0, 1, 0]
]);

const descriptions = {

    H: 'Hadamard: combina amplitudes e cria ou desfaz superposição.',

    X: 'Pauli-X: troca as amplitudes de |0⟩ e |1⟩.',

    Y: 'Pauli-Y: troca amplitudes com fatores de fase imaginários.',

    Z: 'Pauli-Z: inverte a fase de |1⟩.',

    S: 'Porta S: adiciona fase relativa π/2.',

    T: 'Porta T: adiciona fase relativa π/4.'

};

// Oráculo de Grover

const oracle = (v, t) => apply(

    matrix(
        v.map(
            (_, i) => v.map(
                (_, j) => i === j
                    ? (i === t ? -1 : 1)
                    : 0
            )
        )
    ),

    v
);

// Operador de difusão

const diffusion = v => apply(

    matrix(
        v.map(
            (_, i) => v.map(
                (_, j) => 2 / v.length - (i === j ? 1 : 0)
            )
        )
    ),

    v
);


// ==========================================
// FUNÇÕES AUXILIARES DA INTERFACE
// ==========================================

const $ = id => document.getElementById(id);

const put = (id, value) => {
    $(id).textContent = value;
};

const on = (id, fn) => {
    $(id).addEventListener('click', fn);
};

function row(values) {

    const tr = document.createElement('tr');

    values.forEach(v => {

        const td = document.createElement('td');

        td.textContent = v;

        tr.append(td);

    });

    return tr;
}


// ==========================================
// 04 — NAVEGAÇÃO ENTRE MÓDULOS
// ==========================================

function navigation() {

    document.querySelectorAll('.nav-button').forEach(b => {

        b.addEventListener('click', () => {

            document.querySelectorAll('.nav-button').forEach(x => {

                x.classList.toggle('active', x === b);

                x.setAttribute(
                    'aria-pressed',
                    String(x === b)
                );

            });

            document.querySelectorAll('.tab-content').forEach(s => {

                s.hidden = s.id !== b.dataset.tab;

                s.classList.toggle('active', !s.hidden);

            });

        });

    });

}


// ==========================================
// 05 — SIMULADOR DE CIRCUITOS QUÂNTICOS
// ==========================================

let history = [
    {
        op: 'Inicial',
        v: basis(2)
    }
];

const current = () => history[history.length - 1].v;


// Reiniciar circuito

function resetCircuit() {

    history = [
        {
            op: 'Inicial',
            v: basis(2)
        }
    ];

    renderCircuit();

}


// Aplicar porta quântica

function gate(g) {

    history.push({

        op: g,

        v: apply(G[g], current())

    });

    renderCircuit();

}


// Atualizar interface

function renderCircuit() {

    const v = current();

    const p = probs(v);

    const last = history.at(-1).op;

    put(
        'gate-count',
        history.filter(x => G[x.op]).length
    );

    put(
        'current-state',

        p[0] > 1 - 1e-10
            ? '|0⟩'
            : p[1] > 1 - 1e-10
                ? '|1⟩'
                : 'Superposição'
    );

    put(
        'normalization',
        norm(v).toFixed(4)
    );

    put('state-vector', vector(v));

    put('amplitude-alpha', fmt(v[0]));

    put('amplitude-beta', fmt(v[1]));


    // Atualizar probabilidades

    for (let i = 0; i < 2; i++) {

        put(`probability-${i}`, pct(p[i]));

        $(`probability-bar-${i}`).style.height = pct(p[i]);

    }


    // Atualizar representação do circuito

    $('circuit-gates').replaceChildren(

        ...history.slice(1).map(x => {

            const e = document.createElement('span');

            e.className = 'circuit-gate';

            e.textContent = x.op.startsWith('M')
                ? 'M'
                : x.op;

            e.title = x.op;

            return e;

        })

    );


    // Exibir matriz da última porta

    const lastGate = history.slice()
        .reverse()
        .find(x => G[x.op]);

    put(

        'gate-matrix',

        lastGate

            ? `${lastGate.op} =\n` +

            G[lastGate.op].map(
                r => '[ ' + r.map(fmt).join('   ') + ' ]'
            ).join('\n')

            : 'Nenhuma porta aplicada.'

    );

    put(

        'gate-description',

        lastGate

            ? descriptions[lastGate.op]

            : 'Selecione uma porta quântica para começar.'

    );


    // Resultado da medição

    put(

        'measurement-result',

        last.startsWith('M')

            ? `Resultado: ${last.slice(2)}. Estado colapsado.`

            : 'Estado atual antes de uma nova medição.'

    );

    $('undo-gate').disabled = history.length === 1;


    // Atualizar histórico

    $('operation-history').replaceChildren(

        ...history.map(

            (x, i) => row([

                i,

                x.op,

                fmt(x.v[0]),

                fmt(x.v[1]),

                ...probs(x.v).map(pct)

            ])

        )

    );

    drawBloch(v);

}


// Eventos do simulador

function circuitEvents() {

    document.querySelectorAll('[data-gate]').forEach(b => {

        b.addEventListener('click', () => {

            gate(b.dataset.gate);

        });

    });


    // Experimentos predefinidos

    document.querySelectorAll('[data-experiment]').forEach(b => {

        b.addEventListener('click', () => {

            resetCircuit();

            for (const g of b.dataset.experiment) {

                gate(g);

            }

        });

    });


    // Reiniciar

    on('reset-circuit', resetCircuit);


    // Desfazer operação

    on('undo-gate', () => {

        if (history.length > 1) {

            history.pop();

        }

        renderCircuit();

    });


    // Medição e colapso

    on('measure-qubit', () => {

        const k = sample(current());

        history.push({

            op: `M:${ket(k, 2)}`,

            v: basis(2, k)

        });

        renderCircuit();

    });

    resetCircuit();

}


// ==========================================
// 06 — ESFERA DE BLOCH
// ==========================================

// Coordenadas cartesianas do estado quântico

function bloch(v) {

    const q = mul(conj(v[0]), v[1]);

    return [

        2 * q.re,

        2 * q.im,

        abs2(v[0]) - abs2(v[1])

    ];

}


// Desenhar esfera

function drawBloch(v) {

    const xyz = bloch(v);

    ['x', 'y', 'z'].forEach((a, i) => {

        put(

            'bloch-' + a,

            a.toUpperCase() + ': ' + clean(xyz[i]).toFixed(3)

        );

    });

    const cv = $('bloch-canvas');

    const ctx = cv.getContext('2d');

    const cx = cv.width / 2;

    const cy = cv.height / 2;

    const R = 125;


    // Projeção ortográfica 3D para 2D

    const project = ([x, y, z]) => [

        cx + R * (x - y) / Math.sqrt(2),

        cy - R * (

            z * Math.sqrt(3) / 2 +

            (x + y) / (2 * Math.sqrt(2))

        )

    ];


    // Função auxiliar de desenho

    function path(points, color, dash = []) {

        ctx.beginPath();

        ctx.setLineDash(dash);

        points.forEach((p, i) => {

            const [x, y] = project(p);

            if (i) {

                ctx.lineTo(x, y);

            } else {

                ctx.moveTo(x, y);

            }

        });

        ctx.strokeStyle = color;

        ctx.lineWidth = 1;

        ctx.stroke();

        ctx.setLineDash([]);

    }


    // Limpar canvas

    ctx.clearRect(0, 0, cv.width, cv.height);


    // Contorno da esfera

    ctx.beginPath();

    ctx.arc(cx, cy, R, 0, 2 * Math.PI);

    ctx.fillStyle = '#101b30';

    ctx.fill();

    ctx.strokeStyle = '#64748b';

    ctx.stroke();


    // Círculos de referência

    for (let plane = 0; plane < 3; plane++) {

        const points = Array.from(

            { length: 121 },

            (_, i) => {

                const t = i * Math.PI / 60;

                const a = Math.cos(t);

                const b = Math.sin(t);

                return plane === 0

                    ? [a, b, 0]

                    : plane === 1

                        ? [a, 0, b]

                        : [0, a, b];

            }

        );

        path(points, '#475569', [4, 4]);

    }


    // Eixos X, Y e Z

    [

        [1, 0, 0],

        [0, 1, 0],

        [0, 0, 1]

    ].forEach((a, i) => {

        path(

            [

                a.map(x => -1.13 * x),

                a.map(x => 1.13 * x)

            ],

            '#94a3b8'

        );

        const [x, y] = project(

            a.map(x => 1.23 * x)

        );

        ctx.fillStyle = '#cbd5e1';

        ctx.font = '14px sans-serif';

        ctx.fillText(

            ['X', 'Y', 'Z / |0⟩'][i],

            x - 12,

            y

        );

    });


    // Identificação do estado |1⟩

    const [bx, by] = project([0, 0, -1.2]);

    ctx.fillText('|1⟩', bx - 12, by + 12);


    // Vetor do estado quântico

    const [x, y] = project(xyz);

    ctx.beginPath();

    ctx.moveTo(cx, cy);

    ctx.lineTo(x, y);

    ctx.strokeStyle = '#a5b4fc';

    ctx.lineWidth = 3;

    ctx.stroke();


    // Ponto final do vetor

    ctx.beginPath();

    ctx.arc(x, y, 5, 0, 2 * Math.PI);

    ctx.fillStyle = '#2dd4bf';

    ctx.fill();

}


// ==========================================
// 07 — EMARANHAMENTO QUÂNTICO
// ==========================================

let bell = basis(4);

// Hadamard aplicado ao primeiro qubit

const H0 = tensor(G.H, G.I);


// Atualizar interface de Bell

function renderBell(message) {

    put('bell-state', vector(bell));

    $('bell-probabilities').replaceChildren(

        ...probs(bell).map((p, i) => {

            const d = document.createElement('div');

            d.className = 'state-probability';

            const s = document.createElement('span');

            const b = document.createElement('strong');

            s.textContent = ket(i, 4);

            b.textContent = pct(p);

            d.append(s, b);

            return d;

        })

    );


    // Cálculo da concorrência (concurrence)
    // Medida de emaranhamento para estados puros

    const determinant = add(

        mul(bell[0], bell[3]),

        mul(C(-1), mul(bell[1], bell[2]))

    );

    const concurrence = 2 * Math.sqrt(abs2(determinant));

    put(

        'bell-explanation',

        `${message} Concorrência (estado puro): ${num(concurrence)}. ` +

        'Zero indica estado separável; um indica emaranhamento máximo.'

    );

}


// Eventos de emaranhamento

function bellEvents() {

    // Aplicar Hadamard

    on('bell-hadamard', () => {

        bell = apply(H0, bell);

        renderBell('Aplicado H ⊗ I.');

        put('bell-result', 'Aguardando medição.');

    });


    // Aplicar CNOT

    on('bell-cnot', () => {

        bell = apply(CNOT, bell);

        renderBell('Aplicado CNOT.');

        put('bell-result', 'Aguardando medição.');

    });


    // Gerar estado de Bell completo

    on('bell-execute', () => {

        bell = apply(

            CNOT,

            apply(H0, basis(4))

        );

        renderBell('Estado de Bell preparado.');

        put('bell-result', 'Aguardando medição.');

    });


    // Reiniciar

    on('bell-reset', () => {

        bell = basis(4);

        renderBell('Estado inicial.');

        put('bell-result', 'Nenhuma medição realizada.');

    });


    // Medir os dois qubits

    on('bell-measure', () => {

        const k = sample(bell);

        bell = basis(4, k);

        renderBell('Estado após medição.');

        put('bell-result', `Resultado: ${ket(k, 4)}.`);

    });

    renderBell('Estado inicial.');

}


// ==========================================
// 08 — ALGORITMO DE GROVER
// ==========================================

let gv = basis(4);

let gs = 0;


// Desenhar gráficos

function chart(id, values, signed) {

    const cv = $(id);

    const ctx = cv.getContext('2d');

    const w = cv.width;

    const h = cv.height;

    const left = 45;

    const top = 24;

    const bottom = h - 35;

    const lo = signed ? -0.5 : 0;

    const hi = 1;

    const y = v => {

        return bottom -

            (v - lo) / (hi - lo) *

            (bottom - top);

    };

    ctx.clearRect(0, 0, w, h);

    ctx.font = '12px sans-serif';

    ctx.fillStyle = '#cbd5e1';


    // Linhas de referência

    for (let t = lo; t <= hi + 0.01; t += 0.25) {

        ctx.strokeStyle = '#334155';

        ctx.beginPath();

        ctx.moveTo(left, y(t));

        ctx.lineTo(w - 10, y(t));

        ctx.stroke();

        ctx.fillText(

            signed ? num(t) : pct(t),

            2,

            y(t) + 4

        );

    }


    // Barras do gráfico

    values.forEach((v, i) => {

        const x = left +

            (i + 0.5) * (w - left - 10) / 4;

        const bw = 48;

        ctx.fillStyle =

            i === Number($('grover-target').value)

                ? '#2dd4bf'

                : '#818cf8';

        ctx.fillRect(

            x - bw / 2,

            Math.min(y(0), y(v)),

            bw,

            Math.max(1, Math.abs(y(v) - y(0)))

        );

        ctx.fillStyle = '#f1f5f9';

        ctx.textAlign = 'center';

        ctx.fillText(

            signed ? num(v) : pct(v),

            x,

            y(v) + (v < 0 ? 14 : -7)

        );

        ctx.fillText(

            ket(i, 4),

            x,

            h - 10

        );

        ctx.textAlign = 'left';

    });

}


// Atualizar interface de Grover

function renderGrover() {

    chart(

        'grover-amplitudes',

        gv.map(a => a.re),

        true

    );

    chart(

        'grover-probabilities',

        probs(gv),

        false

    );

    put('grover-state', vector(gv));

    put(

        'grover-average',

        'Média das amplitudes: ' +

        num(gv.reduce((s, a) => s + a.re, 0) / 4)

    );

    put(

        'grover-explanation',

        [

            'Estado inicial |00⟩.',

            'H ⊗ H cria superposição uniforme.',

            'Oráculo inverte a fase do alvo.',

            'Difusão reflete amplitudes em torno da média anterior.'

        ][gs]

    );

    put(

        'grover-result',

        gs === 3

            ? `Probabilidade do alvo: ${pct(

                abs2(gv[Number($('grover-target').value)])

            )}`

            : 'Aguardando próxima operação.'

    );

    $('grover-oracle').disabled = gs !== 1;

    $('grover-diffusion').disabled = gs !== 2;

}


// Eventos de Grover

function groverEvents() {

    const reset = () => {

        gv = basis(4);

        gs = 0;

        renderGrover();

    };

    on('grover-reset', reset);

    $('grover-target').addEventListener('change', reset);


    // Superposição uniforme

    on('grover-start', () => {

        gv = apply(

            tensor(G.H, G.H),

            basis(4)

        );

        gs = 1;

        renderGrover();

    });


    // Aplicar oráculo

    on('grover-oracle', () => {

        if (gs === 1) {

            gv = oracle(

                gv,

                Number($('grover-target').value)

            );

            gs = 2;

            renderGrover();

        }

    });


    // Aplicar operador de difusão

    on('grover-diffusion', () => {

        if (gs === 2) {

            gv = diffusion(gv);

            gs = 3;

            renderGrover();

        }

    });

    reset();

}


// ==========================================
// 09 — PROTOCOLO BB84
// ==========================================

// Gerar bit aleatório

const bit = () => Math.random() < 0.5 ? 0 : 1;


// Preparar estado quântico
// Base 0 = Z
// Base 1 = X

const prepare = (b, base) => {

    return base

        ? apply(G.H, basis(2, b))

        : basis(2, b);

};


// Medir estado em uma base

const read = (v, base) => {

    return sample(

        base ? apply(G.H, v) : v

    );

};


// Eventos do BB84

function bb84Events() {

    on('bb84-execute', () => {

        const n = Number($('bb84-bit-count').value);


        // Validação da quantidade de bits

        if (!Number.isInteger(n) || n < 4 || n > 100) {

            put(

                'bb84-result',

                'Informe um inteiro entre 4 e 100.'

            );

            return;

        }

        const eve = $('bb84-eve').checked;

        const A = [];

        const B = [];

        const rows = [];

        let errors = 0;


        // Transmissão dos qubits

        for (let i = 0; i < n; i++) {

            // Bit original de Alice

            const a = bit();


            // Bases escolhidas aleatoriamente

            const ab = bit();

            const bb = bit();

            const eb = eve ? bit() : null;


            // Alice prepara o estado

            let v = prepare(a, ab);


            // Eve intercepta, mede e reenvia

            if (eve) {

                v = prepare(

                    read(v, eb),

                    eb

                );

            }


            // Bob realiza a medição

            const b = read(v, bb);


            // Comparação das bases

            const match = ab === bb;

            if (match) {

                A.push(a);

                B.push(b);

                errors += +(a !== b);

            }


            // Adicionar linha à tabela

            const r = row([

                i + 1,

                a,

                ab ? 'X' : 'Z',

                eve ? (eb ? 'X' : 'Z') : '—',

                bb ? 'X' : 'Z',

                b,

                match ? 'Sim' : 'Não'

            ]);

            if (match) {

                r.className =

                    a === b

                        ? 'match-row'

                        : 'error-row';

            }

            rows.push(r);

        }


        // Atualizar tabela

        $('bb84-table').replaceChildren(...rows);


        // Indicadores

        put('bb84-sent', n);

        put('bb84-matches', A.length);


        // Quantum Bit Error Rate

        put(

            'bb84-qber',

            A.length

                ? pct(errors / A.length)

                : '—'

        );


        // Chaves após seleção de bases

        put(

            'bb84-alice-key',

            A.join('') || '—'

        );

        put(

            'bb84-bob-key',

            B.join('') || '—'

        );


        // Resultado da transmissão

        put(

            'bb84-result',

            A.length

                ? `${errors} erro(s) em ${A.length} bits selecionados. ` +

                (

                    eve

                        ? 'Interceptação simulada: QBER esperado de 25% em muitas repetições.'

                        : 'Canal ideal sem interceptação.'

                ) +

                ' Comparação integral apenas didática; não constitui chave secreta final.'

                : 'Nenhuma base coincidente. Repita a transmissão.'

        );

    });


    // Reiniciar protocolo

    on('bb84-reset', () => {

        $('bb84-table').replaceChildren();

        ['sent', 'matches'].forEach(x => {

            put('bb84-' + x, 0);

        });

        ['qber', 'alice-key', 'bob-key'].forEach(x => {

            put('bb84-' + x, '—');

        });

        put(

            'bb84-result',

            'Aguardando transmissão.'

        );

    });

}


// ==========================================
// 10 — TESTES MATEMÁTICOS AUTOMATIZADOS
// ==========================================

function selfTest() {

    const near = (a, b) => {

        return Math.abs(a - b) < 1e-9;

    };


    // Verificar normalização e probabilidades

    const check = (name, v, p) => {

        if (

            !near(norm(v), 1) ||

            !probs(v).every(

                (x, i) => near(x, p[i])

            )

        ) {

            throw Error(name);

        }

    };


    // Executar sequência de portas

    const seq = s => {

        return [...s].reduce(

            (v, g) => apply(G[g], v),

            basis(2)

        );

    };


    // Teste 1 — Hadamard

    check(

        'H',

        seq('H'),

        [0.5, 0.5]

    );


    // Teste 2 — Reversibilidade

    check(

        'HH',

        seq('HH'),

        [1, 0]

    );


    // Teste 3 — Interferência

    check(

        'HZH',

        seq('HZH'),

        [0, 1]

    );


    // Teste 4 — Estado de Bell

    check(

        'Bell',

        apply(

            CNOT,

            apply(H0, basis(4))

        ),

        [0.5, 0, 0, 0.5]

    );


    // Teste 5 — Grover para todos os alvos

    for (let t = 0; t < 4; t++) {

        check(

            'Grover ' + t,

            diffusion(

                oracle(

                    apply(

                        tensor(G.H, G.H),

                        basis(4)

                    ),

                    t

                )

            ),

            Array.from(

                { length: 4 },

                (_, i) => +(i === t)

            )

        );

    }


    // Teste 6 — Normalização das portas

    for (const g of Object.values(G)) {

        for (let k = 0; k < 2; k++) {

            if (!near(norm(apply(g, basis(2, k))), 1)) {

                throw Error('Norma');

            }

        }

    }


    // Teste 7 — Coordenada Y da esfera de Bloch

    if (!near(bloch(seq('HS'))[1], 1)) {

        throw Error('Bloch Y');

    }


    // Teste 8 — Fase relativa

    if (!near(bloch(seq('HZ'))[0], -1)) {

        throw Error('Fase');

    }


    console.log(

        'QuantumLab: testes matemáticos passaram.'

    );

}


// ==========================================
// 11 — INICIALIZAÇÃO DO SISTEMA
// ==========================================

if (typeof document !== 'undefined') {

    document.addEventListener('DOMContentLoaded', () => {

        selfTest();

        navigation();

        circuitEvents();

        bellEvents();

        groverEvents();

        bb84Events();

    });

} else {

    selfTest();

}
