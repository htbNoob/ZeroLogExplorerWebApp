// Geant4 model of the Radiacode Zero: response to photons and charged particles.
//   zero det  GEOM DIR PARTICLE E_MeV N SEED    pulse heights in the scintillator
//        GEOM  case   14 mm polystyrene cube in a closed 1.5 mm polycarbonate box (as in mc.c)
//              device the same cube inside the full 127 x 34 x 21 mm case with SiPM, circuit board and battery (assumed layout)
//        DIR   front  broad parallel beam onto one face,  iso  isotropic field
//   zero slab PARTICLE E_MeV N SEED             dose at 10 mm depth in a 30 cm slab of ICRU tissue per unit fluence
// Output of det: one line "# ..." with the settings, then "lower_edge_keV counts_dep counts_vis" for each filled bin
// (40 bins per decade). counts x area / N = effective area. vis: energy after Birks quenching (kB = 0.126 mm/MeV).
#include "G4RunManager.hh"
#include "G4RunManagerFactory.hh"
#include "G4NistManager.hh"
#include "G4Box.hh"
#include "G4Tubs.hh"
#include "G4LogicalVolume.hh"
#include "G4PVPlacement.hh"
#include "G4VUserDetectorConstruction.hh"
#include "G4VUserPrimaryGeneratorAction.hh"
#include "G4UserSteppingAction.hh"
#include "G4UserEventAction.hh"
#include "G4ParticleGun.hh"
#include "G4ParticleTable.hh"
#include "G4PhysListFactory.hh"
#include "G4VModularPhysicsList.hh"
#include "G4EmParameters.hh"
#include "G4EmSaturation.hh"
#include "G4LossTableManager.hh"
#include "G4SystemOfUnits.hh"
#include "G4Event.hh"
#include "G4Step.hh"
#include "G4UImanager.hh"
#include "Randomize.hh"
#include "G4PhysicalConstants.hh"
#include <unistd.h>
#include <vector>
#include <cstdio>
#include <cmath>
#include <string>
static std::string MODE,GEOM="case",DIRN="front",PART;static double E0;static G4LogicalVolume*SENS=nullptr;
static const int NB=280;static double Hd[NB],Hv[NB],SUM=0,SUM2=0;static double AREA=1,RD=0;
static int bin(double keV){int b=(int)std::floor(40*std::log10(keV));return b<0?0:b>=NB?NB-1:b;}
struct Det:G4VUserDetectorConstruction{G4VPhysicalVolume*Construct()override{auto*n=G4NistManager::Instance();
  auto*vac=n->FindOrBuildMaterial("G4_Galactic");auto*W=new G4LogicalVolume(new G4Box("w",60*cm,60*cm,60*cm),vac,"w");auto*wp=new G4PVPlacement(nullptr,{},W,"w",nullptr,false,0);
  if(MODE=="slab"){auto*t=n->FindOrBuildMaterial("G4_TISSUE_SOFT_ICRP");auto*icru=new G4Material("ICRU4",1.0*g/cm3,4);icru->AddElement(n->FindOrBuildElement("H"),.101);icru->AddElement(n->FindOrBuildElement("C"),.111);icru->AddElement(n->FindOrBuildElement("N"),.026);icru->AddElement(n->FindOrBuildElement("O"),.762);(void)t;
    auto*S=new G4LogicalVolume(new G4Tubs("s",0,50*cm,15*cm,0,twopi),icru,"s");new G4PVPlacement(nullptr,{0,0,15*cm},S,"s",W,false,0);
    SENS=new G4LogicalVolume(new G4Tubs("l",0,50*cm,.5*mm,0,twopi),icru,"l");new G4PVPlacement(nullptr,{0,0,-15*cm+10*mm},SENS,"l",S,false,0);return wp;}
  auto*ps=n->BuildMaterialWithNewDensity("PS","G4_POLYSTYRENE",1.05*g/cm3);ps->GetIonisation()->SetBirksConstant(0.126*mm/MeV);auto*pc=n->FindOrBuildMaterial("G4_POLYCARBONATE");
  SENS=new G4LogicalVolume(new G4Box("c",7*mm,7*mm,7*mm),ps,"c");
  if(GEOM=="case"){auto*C=new G4LogicalVolume(new G4Box("b",8.5*mm,8.5*mm,8.5*mm),pc,"b");new G4PVPlacement(nullptr,{},C,"b",W,false,0);new G4PVPlacement(nullptr,{},SENS,"c",C,false,0);}
  else{// z: thickness (21 mm), x: length. The cube sits 15 mm from the front end; layout of the other parts is a guess
    auto*air=n->FindOrBuildMaterial("G4_AIR");auto*si=n->FindOrBuildMaterial("G4_Si");auto*fr=new G4Material("FR4",1.85*g/cm3,2);fr->AddMaterial(n->FindOrBuildMaterial("G4_SILICON_DIOXIDE"),.55);fr->AddMaterial(pc,.45);
    auto*bat=new G4Material("LiPo",2.2*g/cm3,5);bat->AddElement(n->FindOrBuildElement("Co"),.25);bat->AddElement(n->FindOrBuildElement("O"),.20);bat->AddElement(n->FindOrBuildElement("C"),.30);bat->AddElement(n->FindOrBuildElement("Al"),.15);bat->AddElement(n->FindOrBuildElement("Cu"),.10);
    const double x0=41.5*mm;/*case centre relative to the cube*/auto*O=new G4LogicalVolume(new G4Box("o",63.5*mm,17*mm,10.5*mm),pc,"o");new G4PVPlacement(nullptr,{x0,0,0},O,"o",W,false,0);
    auto*I=new G4LogicalVolume(new G4Box("i",62*mm,15.5*mm,9*mm),air,"i");new G4PVPlacement(nullptr,{},I,"i",O,false,0);
    new G4PVPlacement(nullptr,{-x0,0,-1*mm},SENS,"c",I,false,0);// cube centre at z=-1 mm
    new G4PVPlacement(nullptr,{-x0+7.5*mm,0,-1*mm},new G4LogicalVolume(new G4Box("s",.5*mm,3*mm,3*mm),si,"s"),"s",I,false,0);
    new G4PVPlacement(nullptr,{0,0,7*mm},new G4LogicalVolume(new G4Box("p",60*mm,15*mm,.5*mm),fr,"p"),"p",I,false,0);
    new G4PVPlacement(nullptr,{20*mm,0,-4*mm},new G4LogicalVolume(new G4Box("t",25*mm,14*mm,3*mm),bat,"t"),"t",I,false,0);}
  return wp;}};
struct Gun:G4VUserPrimaryGeneratorAction{G4ParticleGun g{1};Gun(){auto*p=G4ParticleTable::GetParticleTable()->FindParticle(PART);if(!p){fprintf(stderr,"particle?\n");exit(1);}g.SetParticleDefinition(p);g.SetParticleEnergy(E0*MeV);}
  void GeneratePrimaries(G4Event*e)override{if(MODE=="slab"){g.SetParticlePosition({0,0,-1*mm});g.SetParticleMomentumDirection({0,0,1});}
    else{G4ThreeVector u=DIRN=="iso"?[]{double z=2*G4UniformRand()-1,f=twopi*G4UniformRand(),s=std::sqrt(1-z*z);return G4ThreeVector(s*std::cos(f),s*std::sin(f),z);}():G4ThreeVector(0,0,-1);
      G4ThreeVector a=u.orthogonal().unit(),b=u.cross(a);double r=RD*std::sqrt(G4UniformRand()),f=twopi*G4UniformRand();g.SetParticlePosition(-u*20*cm+a*(r*std::cos(f))+b*(r*std::sin(f)));g.SetParticleMomentumDirection(u);}
    g.GeneratePrimaryVertex(e);}};
static double ED,EV;
struct Step:G4UserSteppingAction{G4EmSaturation*s=G4EmParameters::Instance()->GetEmSaturation();Step(){s->InitialiseG4Saturation();}void UserSteppingAction(const G4Step*st)override{if(st->GetPreStepPoint()->GetTouchableHandle()->GetVolume()->GetLogicalVolume()!=SENS)return;double d=st->GetTotalEnergyDeposit();if(d<=0)return;ED+=d;if(MODE!="slab")EV+=s->VisibleEnergyDepositionAtAStep(st);}};
struct Evt:G4UserEventAction{void BeginOfEventAction(const G4Event*)override{ED=EV=0;}void EndOfEventAction(const G4Event*)override{if(ED<=0)return;SUM+=ED/keV;SUM2+=ED/keV*ED/keV;if(MODE!="slab"){Hd[bin(ED/keV)]++;if(EV>0)Hv[bin(EV/keV)]++;}}};
int main(int c,char**v){MODE=v[1];int a=2;if(MODE=="det"){GEOM=v[a++];DIRN=v[a++];}PART=v[a++];E0=atof(v[a++]);long N=atol(v[a++]);long seed=atol(v[a++]);
  RD=GEOM=="case"?16*mm:35*mm;AREA=pi*RD*RD/cm2;
  G4Random::setTheEngine(new CLHEP::MixMaxRng);G4Random::setTheSeed(seed);auto*rm=G4RunManagerFactory::CreateRunManager(G4RunManagerType::SerialOnly);
  rm->SetUserInitialization(new Det);G4PhysListFactory f;f.SetVerbose(0);bool had=PART=="neutron"||PART=="proton"||PART=="alpha";auto*pl=f.GetReferencePhysList(had?"FTFP_BERT_HP_EMZ":"FTFP_BERT_EMZ");pl->SetVerboseLevel(0);pl->SetDefaultCutValue(10*um);if(MODE=="slab")pl->SetDefaultCutValue(100*um);
  rm->SetUserInitialization(pl);auto*em=G4EmParameters::Instance();em->SetVerbose(0);em->SetBirksActive(true);
  rm->SetUserAction(new Gun);auto*ui=G4UImanager::GetUIpointer();ui->ApplyCommand("/run/verbose 0");ui->ApplyCommand("/process/had/verbose 0");ui->ApplyCommand("/process/em/verbose 0");rm->SetUserAction(new Evt);rm->Initialize();rm->SetUserAction(new Step);rm->BeamOn(N);
  if(MODE=="slab"){// pencil beam, layer of unlimited area = broad beam at a point: dose x fluence^-1
    double m=1.0*0.1;/*g/cm2 of the layer*/double k=1.602176634e-10/*Gy per keV/g -> 1.602e-13*/;(void)k;double pSv=SUM/N/m*1.602176634e-13*1e12,err=std::sqrt(SUM2-SUM*SUM/N)/N/m*1.602176634e-13*1e12;printf("@ slab %s %g %ld %.5g %.3g\n",PART.c_str(),E0,N,pSv,err);}
  else{printf("@ det %s %s %s %g %ld %.6g\n",GEOM.c_str(),DIRN.c_str(),PART.c_str(),E0,N,AREA);for(int i=0;i<NB;i++)if(Hd[i]||Hv[i])printf("= %.5g %.0f %.0f\n",std::pow(10,i/40.),Hd[i],Hv[i]);}
  fflush(stdout);_exit(0);}
