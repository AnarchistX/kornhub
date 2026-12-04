"""Independent SymPy check of every answer for Big Ideas Geometry 5.8, pp. 277-278 (#1-33)."""
from sympy import symbols, sqrt, simplify, Rational, factor, solve, Eq, expand, nsimplify, Point, Triangle

h, k, m, n, p, a, b, c, l, w, x = symbols('h k m n p a b c l w x', positive=True)

def dist(P, Q):
    return simplify(sqrt((Q[0]-P[0])**2 + (Q[1]-P[1])**2))

def mid(P, Q):
    return (simplify((P[0]+Q[0])/2), simplify((P[1]+Q[1])/2))

def slope(P, Q):
    dx = simplify(Q[0]-P[0])
    if dx == 0:
        return 'undefined'
    return simplify((Q[1]-P[1])/dx)

out = []
def rec(label, value):
    out.append((label, value))
    print(f'{label:<34} {value}')

print('=== Ex 1-4 placements (sanity) ===')
rec('1 hyp (legs 3,2)', dist((0,0),(3,2)))           # O(0,0) A(3,0) B(0,2): hyp AB
rec('2 square side 3 diag', dist((0,0),(3,3)))
rec('3 isos right hyp', dist((p,0),(0,p)))
rec('4 scalene base', dist((0,0),(2*m,0)))

print('=== Ex 5-8 lengths ===')
rec('5 hypotenuse', dist((7,0),(0,9)))
rec('6 leg (base 60, h 50)', dist((0,0),(30,50)))      # base (0,0)-(60,0), apex (30,50)
rec('6 leg check other side', dist((60,0),(30,50)))
rec('7 diagonal 5x4', dist((0,0),(5,4)))
rec('8 diagonal square n', dist((0,0),(n,n)))

print('=== Ex 9: A(0,0) B(h,h) C(2h,0) ===')
A, B, C = (0,0), (h,h), (2*h,0)
for nm, P, Q in [('AB',A,B), ('BC',B,C), ('AC',A,C)]:
    rec(f'9 {nm} length', dist(P,Q)); rec(f'9 {nm} slope', slope(P,Q)); rec(f'9 {nm} midpoint', mid(P,Q))
rec('9 slope AB * slope BC', simplify(slope(A,B)*slope(B,C)))
rec('9 AB^2+BC^2 vs AC^2', (simplify(dist(A,B)**2+dist(B,C)**2), simplify(dist(A,C)**2)))

print('=== Ex 10: D(0,n) E(m,n) F(m,0) ===')
D, E, F = (0,n), (m,n), (m,0)
for nm, P, Q in [('DE',D,E), ('EF',E,F), ('DF',D,F)]:
    rec(f'10 {nm} length', dist(P,Q)); rec(f'10 {nm} slope', slope(P,Q)); rec(f'10 {nm} midpoint', mid(P,Q))

print('=== Ex 11: O(0,0) D(h,0) M(2h,0) N(h,k) ===')
N = (h,k)
rec('11 ON', dist((0,0),N)); rec('11 MN', dist((2*h,0),N))

print('=== Ex 12: U(k,0) R(k,k) S(k,2k) T(2k,2k) ===')
rec('12 OT', dist((0,0),(2*k,2*k)))
rec('12 R on line OT? slope OR, RT', (slope((0,0),(k,k)), slope((k,k),(2*k,2*k))))

print('=== Ex 13: O(0,0) P(3,4) M(8,4) N(5,0) ===')
O, P_, M_, N_ = (0,0), (3,4), (8,4), (5,0)
rec('13 OP', dist(O,P_)); rec('13 PM', dist(P_,M_)); rec('13 OM', dist(O,M_))
rec('13 ON', dist(O,N_)); rec('13 NM', dist(N_,M_))

print('=== Ex 14: H(1,4) J(6,4) F(5,0) O(0,0) ===')
H_, J_, F_ = (1,4), (6,4), (5,0)
G_ = mid(H_, F_)
rec('14 G = midpoint HF', G_)
rec('14 midpoint OJ', mid(O, J_))
rec('14 GH, GF', (dist(G_,H_), dist(G_,F_)))
rec('14 GJ, GO', (dist(G_,J_), dist(G_,O)))
rec('14 HJ, FO', (dist(H_,J_), dist(F_,O)))

print('=== Ex 15: D(h,2k) E(2h,2k) C(h,k) B(h,0) O(0,0) ===')
D, E, C, B = (h,2*k), (2*h,2*k), (h,k), (h,0)
rec('15 DE, BO', (dist(D,E), dist(B,O)))
rec('15 DC, BC', (dist(D,C), dist(B,C)))
rec('15 EC, OC', (dist(E,C), dist(O,C)))

print('=== Ex 16: D(-2h,0) E(2h,0) A(0,2k) ===')
D, E, A = (-2*h,0), (2*h,0), (0,2*k)
H_ = mid(D,A); G_ = mid(E,A)
rec('16 H', H_); rec('16 G', G_)
rec('16 DG', dist(D,G_)); rec('16 EH', dist(E,H_))

print('=== Ex 17: A(0,0) B(5,12) C(10,0) ===')
rec('17 AB, BC, AC', (dist((0,0),(5,12)), dist((5,12),(10,0)), dist((0,0),(10,0))))

print('=== Ex 18: A(0,0) B(12,16) C(22,0) ===')
rec('18 AB, BC, AC', (dist((0,0),(12,16)), dist((12,16),(22,0)), dist((0,0),(22,0))))
rec('18 BC approx', float(dist((12,16),(22,0))))
rec('18 fix C(24,0): AB, BC', (dist((0,0),(12,16)), dist((12,16),(24,0))))

print('=== Ex 19: P(0,2) Q(3,-4) R(1,-5) S(-2,1) ===')
P_, Q_, R_, S_ = (0,2), (3,-4), (1,-5), (-2,1)
for nm, U, V in [('PQ',P_,Q_), ('QR',Q_,R_), ('RS',R_,S_), ('SP',S_,P_)]:
    rec(f'19 {nm} slope, length', (slope(U,V), dist(U,V)))
rec('19 diagonals PR, QS', (dist(P_,R_), dist(Q_,S_)))

print('=== Ex 20 sample: midsegment, A(2a,2b) B(2c,0) O(0,0) ===')
Ap, Bp = (2*a,2*b), (2*c,0)
Mm = mid((0,0),Ap); Nm = mid(Ap,Bp)
rec('20 M, N', (Mm, Nm)); rec('20 slope MN, slope OB', (slope(Mm,Nm), slope((0,0),Bp)))
rec('20 MN, OB', (dist(Mm,Nm), dist((0,0),Bp)))

print('=== Ex 21: endpoints (a,b), (-a,-b) ===')
rec('21 midpoint', mid((a,b),(-a,-b)))

print('=== Ex 23: rectangle O(0,0) (l,0) (l,w) (0,w) ===')
rec('23 diag1, diag2', (dist((0,0),(l,w)), dist((l,0),(0,w))))

print('=== Ex 24a: O(0,0) A(2a,0) B(0,2b) ===')
Mh = mid((2*a,0),(0,2*b))
rec('24a M', Mh); rec('24a MO, MA, MB', (dist(Mh,(0,0)), dist(Mh,(2*a,0)), dist(Mh,(0,2*b))))

print('=== Ex 24b: B(0,a) A(a,0) C(-a,0) ===')
rec('24b BA, BC, CA', (dist((0,a),(a,0)), dist((0,a),(-a,0)), dist((-a,0),(a,0))))
rec('24b BA^2+BC^2 - CA^2', simplify(dist((0,a),(a,0))**2 + dist((0,a),(-a,0))**2 - dist((-a,0),(a,0))**2))

print('=== Ex 25-27 ===')
X = symbols('x')
rec('25 6x+13=-5', solve(Eq(6*X+13,-5), X))
rec('26 3(x-1)=-(x+10)', solve(Eq(3*(X-1), -(X+10)), X))
A_ = symbols('a')
rec('27 factor', factor(14*A_**2+23*A_+3))

print('=== Ex 31: square side m ===')
rec('31 diagonal', dist((0,0),(m,m)))

print('=== Ex 32 vertical angles, 33 alternate interior ===')
rec('32 2x+9=3x-4', solve(Eq(2*X+9, 3*X-4), X)); rec('32 angle', 2*13+9)
rec('33 4x=136', solve(Eq(4*X,136), X))
