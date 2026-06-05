
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc,
  query, 
  where, 
  orderBy 
} from "firebase/firestore";
import { db } from "../firebase";
import { Trip, StudentRegistration, PaymentStatus } from '../types';

// URL do Google Apps Script fornecida pelo usuário
const GOOGLE_SHEETS_URL = "https://script.google.com/macros/s/AKfycbybRs6dEnzubzvwgLSRGe00BwCXMiOfIRMMUi1_avCOHgLNw_kYw8KAdGCyk2ord1vy/exec"; 

class FirebaseService {
  private tripsCol = collection(db, "trips");
  private regsCol = collection(db, "registrations");

  async createTrip(trip: Trip): Promise<void> {
    await setDoc(doc(this.tripsCol, trip.id), trip);
  }

  async updateTrip(updatedTrip: Trip): Promise<void> {
    await updateDoc(doc(this.tripsCol, updatedTrip.id), { ...updatedTrip });
  }

  async getTrips(): Promise<Trip[]> {
    const snapshot = await getDocs(this.tripsCol);
    return snapshot.docs.map(doc => doc.data() as Trip);
  }

  async getTrip(id: string): Promise<Trip | undefined> {
    const docRef = doc(this.tripsCol, id);
    const snap = await getDoc(docRef);
    return snap.exists() ? (snap.data() as Trip) : undefined;
  }

  async registerStudent(reg: StudentRegistration): Promise<void> {
    // 1. Salva no Firebase
    await setDoc(doc(this.regsCol, reg.id), reg);
    
    // 2. Envia para o Google Sheets (A até AB)
    if (GOOGLE_SHEETS_URL) {
      try {
        const trip = await this.getTrip(reg.tripId);
        await fetch(GOOGLE_SHEETS_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'CREATE',
            ...reg,
            tripTitle: trip?.title || 'Viagem desconhecida',
            tripSchool: trip?.school || 'Escola desconhecida',
            tripTotalPrice: trip?.totalPrice || 0
          })
        });
      } catch (e) {
        console.error("Erro ao enviar para Google Sheets:", e);
      }
    }
  }

  async getRegistrationsByTrip(tripId: string): Promise<StudentRegistration[]> {
    const q = query(this.regsCol, where("tripId", "==", tripId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as StudentRegistration);
  }

  async getAllRegistrations(): Promise<StudentRegistration[]> {
    const snapshot = await getDocs(this.regsCol);
    return snapshot.docs.map(doc => doc.data() as StudentRegistration);
  }

  async deleteRegistration(regId: string): Promise<void> {
    await deleteDoc(doc(this.regsCol, regId));
  }

  async updateRegistrationPayment(regId: string, status: PaymentStatus, amount: number): Promise<void> {
    // 1. Atualiza no Firebase
    const docRef = doc(this.regsCol, regId);
    await updateDoc(docRef, {
      "financial.status": status,
      "financial.paidAmount": amount
    });

    // 2. Sincroniza com Google Sheets (Atualiza AA e AB)
    if (GOOGLE_SHEETS_URL) {
      try {
        const regSnap = await getDoc(docRef);
        if (regSnap.exists()) {
          const reg = regSnap.data() as StudentRegistration;
          await fetch(GOOGLE_SHEETS_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'UPDATE_PAYMENT',
              studentCpf: reg.student.cpf,
              paidAmount: amount,
              status: status
            })
          });
        }
      } catch (e) {
        console.error("Erro ao sincronizar pagamento com Sheets:", e);
      }
    }
  }

  async updateRegistration(updatedReg: StudentRegistration): Promise<void> {
    const docRef = doc(this.regsCol, updatedReg.id);
    await updateDoc(docRef, { ...updatedReg });
    
    // Sincroniza com Sheets em caso de edição manual dos dados ou financeiro
    if (GOOGLE_SHEETS_URL) {
      try {
        await fetch(GOOGLE_SHEETS_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'UPDATE_PAYMENT',
            studentCpf: updatedReg.student.cpf,
            paidAmount: updatedReg.financial.paidAmount,
            status: updatedReg.financial.status
          })
        });
      } catch (e) {}
    }
  }
}

export const mockService = new FirebaseService();
