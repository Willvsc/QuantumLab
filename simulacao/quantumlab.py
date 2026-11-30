"""QuantumLab: simulacao ideal de portas, Bell e Grover, sem dependencias."""
from math import sqrt, isclose
H = [[1/sqrt(2),1/sqrt(2)],[1/sqrt(2),-1/sqrt(2)]]
X = [[0,1],[1,0]]
Z = [[1,0],[0,-1]]
I = [[1,0],[0,1]]
CNOT = [[1,0,0,0],[0,1,0,0],[0,0,0,1],[0,0,1,0]]
def aplicar(m,v):
    return [sum(a*b for a,b in zip(linha,v)) for linha in m]
def tensor(a,b):
    return [[x*y for x in la for y in lb] for la in a for lb in b]
def verificar(nome,v,esperado):
    p=[abs(a)**2 for a in v]
    assert isclose(sum(p),1,abs_tol=1e-12)
    assert all(isclose(a,b,abs_tol=1e-12) for a,b in zip(p,esperado))
    print(nome, 'amplitudes:', [round(a.real,6) for a in v], 'probabilidades:', [round(a,6) for a in p])
for nome,portas,esperado in [('H',[H],[.5,.5]),('HH',[H,H],[1,0]),('HZH',[H,Z,H],[0,1]),('ZH',[Z,H],[.5,.5]),('HZ',[H,Z],[.5,.5])]:
    v=[1,0]
    for porta in portas: v=aplicar(porta,v)
    verificar(nome,v,esperado)
v=aplicar(CNOT,aplicar(tensor(H,I),[1,0,0,0]))
verificar('Bell',v,[.5,0,0,.5])
v=aplicar(tensor(H,H),[1,0,0,0])
verificar('Grover: inicial',v,[.25]*4)
v[2]*=-1
verificar('Grover: oraculo',v,[.25]*4)
media=sum(v)/4
v=[2*media-a for a in v]
verificar('Grover: difusao',v,[0,0,1,0])
print('Todos os testes passaram.')
