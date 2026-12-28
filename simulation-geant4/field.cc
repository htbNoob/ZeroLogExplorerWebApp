// Radiation fields of natural and artificial sources with Geant4, from the decay of the nuclides themselves.
//   field room  SRC N SEED     nuclide spread evenly in the concrete of a 4 x 5 x 2.8 m room with 20 cm walls; SRC with ending ":air" = in the room air
//   field soil  SRC N SEED     nuclide in soil: evenly to 80 cm depth; ending ":fallout" = exponential, relaxation depth 5 g/cm2
//   field point SRC N SEED     photons that leave a small unshielded source (0.5 mm plastic)
// SRC: K40, U238, Th232 (whole chain in equilibrium: one decay of each member), or a single nuclide such as Cs137, Co60, Pb214
// Output: "@ mode src N", then "= lower_edge_MeV fluence" (cm^-2 per decay per cm3 for the volume sources, per decay for point), 200 bins per decade
#include "G4RunManagerFactory.hh"
#include "G4NistManager.hh"
#include "G4Box.hh"
#include "G4Orb.hh"
#include "G4LogicalVolume.hh"
#include "G4PVPlacement.hh"
#include "G4VUserDetectorConstruction.hh"
#include "G4VUserPrimaryGeneratorAction.hh"
#include "G4UserSteppingAction.hh"
#include "G4UserTrackingAction.hh"
#include "G4UserStackingAction.hh"
#include "G4ParticleGun.hh"
#include "G4IonTable.hh"
#include "G4Gamma.hh"
#include "G4Alpha.hh"
#include "G4VModularPhysicsList.hh"
#include "G4EmStandardPhysics_option4.hh"
#include "G4EmStandardPhysics.hh"
#include "G4DecayPhysics.hh"
#include "G4RadioactiveDecayPhysics.hh"
#include "G4SystemOfUnits.hh"
#include "G4PhysicalConstants.hh"
#include "G4Event.hh"
#include "G4Step.hh"
#include "G4UImanager.hh"
#include "Randomize.hh"
#include <unistd.h>
#include <cstdio>
#include <cmath>
#include <string>
static std::string MODE,SRC,HOW;static int Z,A,ZE=0,AE=0;static const int NB=1200;static double F[NB];static double VOL=1;/*cm3*/static G4LogicalVolume*SCORE=nullptr;static const double ZS=1*m;
static void score(double E,double w){int b=(int)std::floor(200*(std::log10(E/MeV)+3));if(b>=0&&b<NB)F[b]+=w;}
static const double HX=2*m,HY=2.5*m,HZ=1.4*m,TW=20*cm,RS=35*cm;
struct Det:G4VUserDetectorConstruction{G4VPhysicalVolume*Construct()override{auto*n=G4NistManager::Instance();auto*air=n->FindOrBuildMaterial("G4_AIR");auto*vac=n->FindOrBuildMaterial("G4_Galactic");
  if(MODE=="room"){auto*W=new G4LogicalVolume(new G4Box("w",HX+TW+1*m,HY+TW+1*m,HZ+TW+1*m),vac,"w");auto*wp=new G4PVPlacement(nullptr,{},W,"w",nullptr,false,0);
    auto*con=n->BuildMaterialWithNewDensity("con","G4_CONCRETE",2.3*g/cm3);auto*C=new G4LogicalVolume(new G4Box("c",HX+TW,HY+TW,HZ+TW),con,"c");new G4PVPlacement(nullptr,{},C,"c",W,false,0);
    auto*I=new G4LogicalVolume(new G4Box("i",HX,HY,HZ),air,"i");new G4PVPlacement(nullptr,{},I,"i",C,false,0);SCORE=new G4LogicalVolume(new G4Orb("s",RS),air,"s");new G4PVPlacement(nullptr,{},SCORE,"s",I,false,0);
    VOL=HOW=="air"?8*HX*HY*HZ/cm3:(8*(HX+TW)*(HY+TW)*(HZ+TW)-8*HX*HY*HZ)/cm3;return wp;}
  if(MODE=="soil"){auto*W=new G4LogicalVolume(new G4Box("w",3*km,3*km,.6*km),vac,"w");auto*wp=new G4PVPlacement(nullptr,{},W,"w",nullptr,false,0);
    // soil after Beck: SiO2 67.5, Al2O3 13.5, Fe2O3 4.5, CO2 4.5, H2O 10 %
    auto*s=new G4Material("soil",1.6*g/cm3,6);double si=.675*28.086/60.084,al=.135*2*26.982/101.961,fe=.045*2*55.845/159.69,c=.045*12.011/44.009,h=.1*2*1.008/18.015;s->AddElement(n->FindOrBuildElement("Si"),si);s->AddElement(n->FindOrBuildElement("Al"),al);s->AddElement(n->FindOrBuildElement("Fe"),fe);s->AddElement(n->FindOrBuildElement("C"),c);s->AddElement(n->FindOrBuildElement("H"),h);s->AddElement(n->FindOrBuildElement("O"),1-si-al-fe-c-h);
    auto*S=new G4LogicalVolume(new G4Box("s",3*km,3*km,1*m),s,"s");new G4PVPlacement(nullptr,{0,0,-1*m},S,"s",W,false,0);auto*A1=new G4LogicalVolume(new G4Box("a",3*km,3*km,250*m),air,"a");new G4PVPlacement(nullptr,{0,0,250*m},A1,"a",W,false,0);return wp;}
  auto*W=new G4LogicalVolume(new G4Box("w",1*m,1*m,1*m),vac,"w");auto*wp=new G4PVPlacement(nullptr,{},W,"w",nullptr,false,0);auto*P=new G4LogicalVolume(new G4Orb("p",.5*mm),n->FindOrBuildMaterial("G4_POLYSTYRENE"),"p");new G4PVPlacement(nullptr,{},P,"p",W,false,0);SCORE=P;return wp;}};
struct Gun:G4VUserPrimaryGeneratorAction{G4ParticleGun g{1};void GeneratePrimaries(G4Event*e)override{static G4ParticleDefinition*ion=nullptr;if(!ion){ion=G4IonTable::GetIonTable()->GetIon(Z,A,0.);g.SetParticleDefinition(ion);g.SetParticleCharge(0);g.SetParticleEnergy(0);}
  G4ThreeVector p;if(MODE=="room"){if(HOW=="air")p={(2*G4UniformRand()-1)*HX,(2*G4UniformRand()-1)*HY,(2*G4UniformRand()-1)*HZ};else do p={(2*G4UniformRand()-1)*(HX+TW),(2*G4UniformRand()-1)*(HY+TW),(2*G4UniformRand()-1)*(HZ+TW)};while(std::fabs(p.x())<HX&&std::fabs(p.y())<HY&&std::fabs(p.z())<HZ);}
  else if(MODE=="soil"){double z=HOW=="fallout"?-std::log(G4UniformRand())*5/1.6*cm:G4UniformRand()*80*cm;if(z>99*cm)z=99*cm;p={0,0,-z};}
  g.SetParticlePosition(p);g.GeneratePrimaryVertex(e);}};
struct Step:G4UserSteppingAction{void UserSteppingAction(const G4Step*s)override{auto*t=s->GetTrack();if(t->GetDefinition()!=G4Gamma::Definition())return;auto*a=s->GetPreStepPoint();double E=a->GetKineticEnergy();
  if(MODE=="room"){if(a->GetTouchableHandle()->GetVolume()->GetLogicalVolume()==SCORE)score(E,s->GetStepLength()/cm/(4./3*pi*RS*RS*RS/cm3));}
  else if(MODE=="soil"){double z0=a->GetPosition().z(),z1=s->GetPostStepPoint()->GetPosition().z();if((z0<ZS&&z1>=ZS)||(z0>ZS&&z1<=ZS)){double c=std::fabs(a->GetMomentumDirection().z());score(E,1/std::max(c,.005));}}
  else if(a->GetTouchableHandle()->GetVolume()->GetLogicalVolume()==SCORE&&s->GetPostStepPoint()->GetStepStatus()==fGeomBoundary){score(s->GetPostStepPoint()->GetKineticEnergy(),1);t->SetTrackStatus(fStopAndKill);}}};
struct Stack:G4UserStackingAction{G4ClassificationOfNewTrack ClassifyNewTrack(const G4Track*t)override{auto*d=t->GetDefinition();if(d==G4Alpha::Definition()||d->GetParticleName().find("nu_")!=std::string::npos)return fKill;// alphas and neutrinos never reach the detector
  if(d->GetParticleType()=="nucleus"&&t->GetTrackID()>1){if(ZE&&d->GetAtomicNumber()==ZE&&d->GetAtomicMass()==AE&&((const G4Ions*)d)->GetExcitationEnergy()<1*eV)return fKill;const_cast<G4Track*>(t)->SetKineticEnergy(0);}return fUrgent;}};
struct Phys:G4VModularPhysicsList{Phys(){SetVerboseLevel(0);if(MODE=="point")RegisterPhysics(new G4EmStandardPhysics_option4(0));else RegisterPhysics(new G4EmStandardPhysics(0));RegisterPhysics(new G4DecayPhysics(0));RegisterPhysics(new G4RadioactiveDecayPhysics(0));SetDefaultCutValue(MODE=="point"?.1*mm:2*mm);}};
int main(int c,char**v){MODE=v[1];SRC=v[2];long N=atol(v[3]);auto k=SRC.find(':');if(k!=std::string::npos){HOW=SRC.substr(k+1);SRC=SRC.substr(0,k);}
  size_t i=0;while(!isdigit(SRC[i]))i++;std::string el=SRC.substr(0,i);A=atoi(SRC.c_str()+i);Z=G4NistManager::Instance()->GetZ(el);if(v[1]&&c>5){std::string e=v[5];size_t j=0;while(!isdigit(e[j]))j++;ZE=G4NistManager::Instance()->GetZ(e.substr(0,j));AE=atoi(e.c_str()+j);}
  G4Random::setTheEngine(new CLHEP::MixMaxRng);G4Random::setTheSeed(atol(v[4]));auto*rm=G4RunManagerFactory::CreateRunManager(G4RunManagerType::SerialOnly);rm->SetUserInitialization(new Det);rm->SetUserInitialization(new Phys);rm->SetUserAction(new Gun);rm->SetUserAction(new Step);rm->SetUserAction(new Stack);
  auto*ui=G4UImanager::GetUIpointer();rm->Initialize();ui->ApplyCommand("/process/had/rdm/thresholdForVeryLongDecayTime 1.0e+60 year");ui->ApplyCommand("/process/had/rdm/verbose 0");ui->ApplyCommand("/run/verbose 0");rm->BeamOn(N);
  // volume sources: result per (decay per cm3); soil: per decay per cm2 of ground -> 80 cm deep
  double n=MODE=="room"?VOL/N:MODE=="soil"?(HOW=="fallout"?1.:80.)/N:1./N;printf("@ %s %s%s %ld\n",MODE.c_str(),SRC.c_str(),HOW.empty()?"":(":"+HOW).c_str(),N);for(int b=0;b<NB;b++)if(F[b]>0)printf("= %.6g %.5g\n",std::pow(10,b/200.-3),F[b]*n);fflush(stdout);_exit(0);}
