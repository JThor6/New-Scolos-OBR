// Orb Psalm type balance (Dec 24 2026): 3 plain fighters + 1 of a type vs the same enemies. gcc -O3 orb-types.c && ./a.out
// Plays powers, Mage spells and summons, Priest strikes and heals. Not: movement, Combat Options, utility powers, control spells.
// Orb Psalm balance: 3 plain fighters + 1 of each type vs the same enemies
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
static uint64_t s=88172645463325252ULL; static inline uint32_t R(){s^=s<<13;s^=s>>7;s^=s<<17;return s>>32;}
static int d4(int*nat){int t=0;for(int i=0;i<4;i++)t+=(int)(R()%3)-1;*nat=t==4?1:t==-4?-1:0;return t;}
enum{PLAIN,HEX,PIT,NOBLE,REV,VAMP,CHANGE,MAGE,PRIEST,NT};
const char*N[]={"No power","Hex Hunter","Pit Fighter","Fallen Noble","Revenant","Half Vampire","Changeling","Mage","Priest"};
typedef struct{int side,type,adr,ab,atk,db,mook,t[7],used,init;
 int sk,res,avatar,slip,bats,wsT,wsOwner,brk,corpse,ct[7],cab,first;}F;
static int out(F*f){return f->t[6]||(!f->mook&&f->t[5]);}
static int pen(F*f){return f->corpse?0:(!f->mook&&(f->t[4]||f->t[5]))?-1:0;}
static int wnd(int d){return d>=9?5:d>=7?4:d>=5?3:d>=3?2:d>=1?1:0;}
static void mark(int*t,int w){static int st[]={0,0,3,4,5,6};if(w<=0)return;for(int i=st[w];i<7;i++)if(!t[i]){t[i]=1;return;}}
static F f[24];static int n;static int weakOn=-1,weakBy=-1,weakLive=0; static int RA=0,SD=2,MD=3,MP=0,PP=0,RP=0,BATN=3,SPN=3,HV_DB=1,HV_ACT=1;
static void hurt(F*d,int dmg){ if(d->corpse){mark(d->ct,wnd(dmg)); if(d->ct[6]){d->corpse=0; int k=0; for(int i=0;i<n&&k<2;i++)if(f[i].side!=d->side&&!out(&f[i])){int x=3-f[i].ab; if(x>0)mark(f[i].t,wnd(x)); k++;}}}
 else mark(d->t,wnd(dmg)); if(d->slip&&(d->t[4]||d->t[5]))d->slip=0;}
// resolve given attack total
static int res(F*a,int di,int at,int an,int adice,int db){F*d=&f[di];int dn,dd=d4(&dn);
 if(di==weakOn&&a->side==0&&weakLive){at+=2;}
 int dt=dd+d->adr+pen(d);int nat=0;int del;
 int hN=an==1||dn==-1,mN=an==-1||dn==1; if(an&&an==dn){del=(at-adice)-(dt-dd);nat=0;hN=mN=0;} else {del=at-dt; if(an==1)nat=1; else if(an==-1)nat=-1; else if(dn==-1)nat=1;}
 int hit=nat==1||(nat!=-1&&del>=0); if(d->bats)hit=0; if(!hit)return 0;
 int ab=d->corpse?d->cab:d->ab+d->avatar; int dmg=del+(db>0?db:0)-ab; if(nat==1&&dmg<1)dmg=1;
 if(di==weakOn&&a->side==0&&weakLive==1){weakLive=2;d->brk=1;}
 hurt(d,dmg);return 1;}
static int left(F*x){int k=0;for(int i=0;i<(x->mook?7:6);i++)k+=!x->t[i];return k;}
static int cnt(int side){int k=0;for(int i=0;i<n;i++)k+=f[i].side==side&&!out(&f[i]);return k;}
static int focus(int side){int b=-1;for(int i=0;i<n;i++)if(f[i].side==side&&!out(&f[i])&&(b<0||left(&f[i])<left(&f[b])))b=i;return b;}
static int tough(int side){int b=-1;for(int i=0;i<n;i++)if(f[i].side==side&&!out(&f[i])&&(b<0||f[i].atk+f[i].db+left(&f[i])>f[b].atk+f[b].db+left(&f[b])))b=i;return b;}
static int rnd(int side){int k=cnt(side);if(!k)return-1;k=R()%k;for(int i=0;i<n;i++)if(f[i].side==side&&!out(&f[i])&&!k--)return i;return-1;}
static void swing(F*a,int di,int plus,int ks){int an,ad=d4(&an);if(ks){ad=4;an=1;}int m=a->atk+pen(a)+plus-a->brk;if(a->slip)m+=1;if(a->corpse&&a->first){m+=2;a->first=0;} if(a->side==1&&f[di].slip)m-=2; res(a,di,ad+m,an,ad,a->db);}
static void turn(int i,int pow){F*a=&f[i];a->bats=0; if(i==weakBy){weakLive=0;weakOn=weakBy=-1;}
 int foe=1-a->side; if(!cnt(foe))return;
 if(a->side==1){swing(a,rnd(0),0,0);return;}
 int T=focus(1);
 if(pow&&!a->used)switch(a->type){
  case HEX:a->used=1;weakOn=tough(1);weakBy=i;weakLive=1;swing(a,weakOn,0,0);return;
  case PIT:a->used=1;swing(a,tough(1),0,1);return;
  case CHANGE:a->used=1;a->slip=1;break;
  case NOBLE:a->used=1;for(int k=0;k<3&&cnt(1);k++)swing(a,focus(1),0,0);return;
  case VAMP:{int w=0;for(int k=0;k<6;k++)w+=a->t[k]; {a->used=1;int an,ad=d4(&an),m=a->atk+pen(a)+2,h=0,k=0;
    for(int j=0;j<n&&k<BATN;j++)if(f[j].side==1&&!out(&f[j])){h|=res(a,j,ad+m,an,ad,HV_DB+(a->db-2>0?1:0));k++;}
    if(h){for(int q=0;q<5;q++)a->t[q]=a->t[q+1];a->t[5]=0;} a->bats=1; if(HV_ACT)return; if(!cnt(1))return; T=focus(1);} break;}
  case REV:{int hu=0;for(int k=0;k<6;k++)hu+=a->t[k]; if(RP&&!a->t[3]&&!a->t[4]&&hu<2)break; int c=-1;for(int j=0;j<n;j++)if(f[j].side==1&&f[j].t[6])if(c<0||!f[j].mook)c=j; if(c>=0){a->used=1;a->corpse=1;a->first=1;memset(a->ct,0,sizeof a->ct);if(f[c].mook)a->ct[3]=a->ct[4]=a->ct[5]=1;a->cab=f[c].ab;if(!RA)return;}break;}
  case MAGE:a->used=1;a->avatar=1;break;
  case PRIEST:{a->used=1;int an,ad=d4(&an);res(a,tough(1),ad+a->sk+pen(a),an,ad,4);return;}
 }
 if(a->type==PRIEST&&PP==1&&a->res>=2){a->res-=2;int an,ad=d4(&an);res(a,tough(1),ad+a->sk+pen(a),an,ad,4);return;}
 if(a->type==PRIEST&&a->res>0){int b=-1,bs=0;for(int j=0;j<n;j++)if(f[j].side==0&&!f[j].t[6]){int v=f[j].t[5]?100:f[j].t[4]?40:0;if(v>bs){bs=v;b=j;}}
  if(b>=0){a->res--;for(int q=0;q<5;q++)f[b].t[q]=f[b].t[q+1];f[b].t[5]=0;return;}}
 if(a->type==MAGE&&MP==2)a->res=0;
 if(a->type==MAGE&&MP==1&&a->res>=4&&!a->first){a->first=1;int an,ad=d4(&an),tot=ad+a->sk+a->avatar+pen(a);a->res-=4;if(tot>=4&&an>=0||an==1){F x;memset(&x,0,sizeof x);x.side=0;x.type=99;x.adr=1;x.ab=2;x.atk=1;x.db=2;x.t[0]=x.t[1]=x.t[4]=x.t[5]=1;x.mook=1;x.sk=n;f[n++]=x;} if(an==-1)mark(a->t,1);return;}
 if(a->type==MAGE&&a->res>=2){int an,ad=d4(&an),tot=ad+a->sk+a->avatar+pen(a);int area=a->res>=4&&cnt(1)>=3; if(area){a->res-=4;if(tot>=4&&an>=0||an==1){int k=0;for(int j=0;j<n&&k<SPN;j++)if(f[j].side==1&&!out(&f[j])){res(a,j,tot,an,ad,MD);k++;}}}
   else{a->res-=2;if(tot>=2||an==1)res(a,T,tot,an,ad,SD);} if(an==-1)mark(a->t,1);return;}
 swing(a,T,0,0);}
typedef struct{double win,down,dead,rounds,kills;}O;
static F mk(int side,int type,int adr,int ab,int atk,int db,int mook){F x;memset(&x,0,sizeof x);x.side=side;x.type=type;x.adr=adr;x.ab=ab;x.atk=atk;x.db=db;x.mook=mook;if(mook)x.t[3]=x.t[4]=x.t[5]=1;return x;}
static F hero(int type,int L){ // L 0 or 6. fighters Adr 2, RS 1, attack skill: +3 / +5
 int up=L?2:0; if(type==MAGE){F x=mk(0,type,1,1,1+(L?1:0),4,0);x.sk=3+up;x.res=6+L/2;return x;}
 if(type==PRIEST){F x=mk(0,type,1,1,1+(L?1:0),4,0);x.sk=3+up;x.res=2+L/2;return x;}
 return mk(0,type,2,3,3+up,4,0);}
static O run(int type,int L,F*foes,int nf,int pow,int solo,int runs){O o={0};
 for(int r=0;r<runs;r++){n=0;weakOn=weakBy=-1;weakLive=0; if(!solo)for(int i=0;i<3;i++)f[n++]=hero(PLAIN,L); f[n++]=hero(type,L);for(int i=0;i<nf;i++)f[n++]=foes[i];
  int ord[24];for(int i=0;i<n;i++){int x;f[i].init=(d4(&x)+f[i].adr)*1000+(f[i].side==0?500:0)+R()%400;ord[i]=i;}
  for(int i=0;i<n;i++)for(int j=i+1;j<n;j++)if(f[ord[j]].init>f[ord[i]].init){int t=ord[i];ord[i]=ord[j];ord[j]=t;}
  int n0=n,rd=0;while(rd<20&&cnt(0)&&cnt(1)){rd++;for(int k=0;k<n0;k++){int m0=n;if(!out(&f[ord[k]])&&cnt(0)&&cnt(1)){for(int q=0;q<m0;q++)if(f[ord[k]].type==MAGE&&f[q].type==99&&!out(&f[q])&&cnt(1))swing(&f[q],focus(1),0,0);turn(ord[k],pow);}}}
  int dn=0,de=0;for(int i=0;i<n;i++)if(f[i].side==0&&f[i].type!=99){dn|=f[i].t[5]||f[i].t[6];de|=f[i].t[6];}
  o.win+=!cnt(1);o.down+=dn;o.dead+=de;o.rounds+=rd;}
 o.win*=100./runs;o.down*=100./runs;o.dead*=100./runs;o.rounds/=runs;return o;}
int main(){int runs=60000;
 if(0)for(int L=0;L<=6;L+=6){int u=L?2:0; F A[8],B[8],C[8];
  for(int i=0;i<4;i++)A[i]=mk(1,0,0+u/2+0,1+u/2,2+u,3,0); A[4]=mk(1,0,u/2,1+u/2,2+u,3,0);
  B[0]=mk(1,0,2+u/2,3+u/2,4+u,4+u/2,0);for(int i=1;i<6;i++)B[i]=mk(1,0,u/2,1+u/2,2+u,2,1);
  C[0]=mk(1,0,3+u/2,4,5+u,6+u/2,0);
  struct{const char*n;F*e;int k;}E[]={{"5 equal enemies",A,5},{"boss + 5 minions",B,6},{"one big boss",C,1}};
  for(int e=0;e<3;e++){printf("\nLEVEL %d  %s\n%-14s %6s %6s %6s %6s | power spent: down rounds\n",L,E[e].n,"4th hero","win","down","dead","rnds");
   for(int t=0;t<NT;t++){O o=run(t,L,E[e].e,E[e].k,1,0,runs); F keep; O p=run(t,L,E[e].e,E[e].k,0,0,runs/2);printf("%-14s %6.1f %6.1f %6.1f %6.2f | %6.1f %6.2f\n",N[t],o.win,o.down,o.dead,o.rounds,p.down,p.rounds);}}}
 for(int L=0;L<=6;L+=6){int u=L?2:0;F A[8],B[8],C[1];for(int i=0;i<5;i++)A[i]=mk(1,0,u/2,1+u/2,2+u,3,0);B[0]=mk(1,0,2+u/2,3+u/2,4+u,4+u/2,0);for(int i=1;i<6;i++)B[i]=mk(1,0,u/2,1+u/2,2+u,2,1);C[0]=mk(1,0,3+u/2,4,5+u,6+u/2,0);
 F*e[]={A,B,C};int k[]={5,6,1};
 #define SH(nm,ty) {printf("L%d %-34s",L,nm);for(int q=0;q<3;q++){O o=run(ty,L,e[q],k[q],1,0,60000);printf(" | win %5.1f down %5.1f dead %5.1f r %.2f",o.win,o.down,o.dead,o.rounds);}puts("");}
 SH("plain fighter",PLAIN) SH("revenant now",REV) RA=1;SH("revenant, rising takes no action",REV) RA=0;
 SH("mage now",MAGE) SD=3;SH("mage, small +3",MAGE) SD=4;SH("mage, small +4",MAGE) MD=4;SH("mage, small +4 medium +4",MAGE) SD=2;MD=3;}
 // single-attack odds vs Adr 0 Armor 1, and Adr 2 Armor 3: average damage per action at level 0
 for(int c=0;c<2;c++){int ad=c?2:0,ab=c?3:1;double w[4]={0};int M=4000000;for(int i=0;i<M;i++){int n1,n2;int a=d4(&n1),d=d4(&n2);int m[4]={1,3,4,3},db[4]={4,2,2,4};for(int q=0;q<4;q++){int tot=a+m[q];if((q==1||q==2)&&tot<2)continue;int del=tot-d-ad;if(del>=0){int x=del+db[q]-ab;if(x>0)w[q]+=x;}}}
  printf("target Adr %d Armor %d avg damage: bow+1/+4 %.2f  small spell+3/+2 %.2f  small spell w/ Avatar %.2f  fighter/smite +3/+4 %.2f\n",ad,ab,w[0]/M,w[1]/M,w[2]/M,w[3]/M);}
}
