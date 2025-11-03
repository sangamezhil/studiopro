

'use client';

import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  Timestamp,
  type Firestore,
  addDoc,
} from 'firebase/firestore';
import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    updatePassword,
    deleteUser as deleteAuthUser,
    getAuth,
    reauthenticateWithCredential,
    EmailAuthProvider
} from 'firebase/auth';
import { initialCustomers, initialLoans, initialInvestments, initialExpenses } from './initial-data';
import { getSdks } from '@/firebase';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';


// Helper to get Firestore instance
const getFirestoreDB = (): Firestore => {
  return getSdks(getApp()).firestore;
}
import { getApp } from 'firebase/app';


export type Customer = {
  id: string;
  name: string;
  dob: Date;
  mobile1: string;
  mobile2?: string;
  idType: 'Aadhaar' | 'PAN' | 'Ration' | 'Voter' | 'Bank' | 'Gas';
  idNumber: string;
  address: string;
};

export type Loan = {
  id: string;
  tempId?: string;
  customerId: string;
  loanType: 'Individual' | 'Group';
  groupName?: string;
  groupLeader?: string;
  groupSize?: number;
  groupMembers?: string[];
  loanAmount: number;
  repaymentAmount: number;
  repaymentWeeks: number;
  interestRate: number;
  docCharges: number;
  insuranceCharges: number;
  disbursalAmount: number;
  status: 'Active' | 'Overdue' | 'Closed' | 'Pending' | 'Rejected';
  startDate: Date;
  nextDueDate: Date;
  collections: { date: Date; amount: number }[];
  totalCollected: number;
  outstanding: number;
  overdueAmount: number;
};

export type Investment = {
  id: string;
  date: Date;
  amount: number;
  description: string;
};

export type Expense = {
  id: string;
  date: Date;
  amount: number;
  description: string;
};

// --- User Management Functions ---

export const createUser = async (username: string, password: string, role: 'admin' | 'agent') => {
    const auth = getAuth(getApp());
    const db = getFirestoreDB();

    const email = `${username}@fintrack.app`;
    
    return createUserWithEmailAndPassword(auth, email, password)
        .then(userCredential => {
            const user = userCredential.user;
            const userDocRef = doc(db, 'users', user.uid);
            const userData = { username, role };
            return setDoc(userDocRef, userData)
                .catch(err => {
                    errorEmitter.emit('permission-error', new FirestorePermissionError({
                        path: userDocRef.path,
                        operation: 'create',
                        requestResourceData: userData
                    } satisfies SecurityRuleContext));
                    throw err; 
                });
        });
};

export const updateUser = async (userId: string, data: { username?: string; password?: string }) => {
    const db = getFirestoreDB();
    const userDocRef = doc(db, 'users', userId);
    
    const updates: { username?: string } = {};
    if (data.username) {
        updates.username = data.username;
    }
    
    if (Object.keys(updates).length > 0) {
        await updateDoc(userDocRef, updates).catch(err => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'update',
                requestResourceData: updates,
            } satisfies SecurityRuleContext));
            throw err;
        });
    }

    if (data.password) {
        // This is not a secure client-side operation for other users.
        // Firebase Admin SDK should be used on a backend for this.
        // This is a placeholder and will likely fail due to security rules/lack of re-authentication.
        console.error("Client-side password change for another user is not recommended.");
    }
};

export const deleteUser = async (userId: string) => {
    const db = getFirestoreDB();
    const userDocRef = doc(db, "users", userId);
    return deleteDoc(userDocRef)
        .catch(err => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'delete'
            } satisfies SecurityRuleContext));
            throw err;
        });
    // Note: Deleting from Firebase Auth requires a backend function.
    // We are only deleting the role document in Firestore here.
}



// --- Data Upload Function ---
export const uploadInitialData = async () => {
    const db = getFirestoreDB();
    const batch = writeBatch(db);

    // Create initial users in Auth and Firestore
    try {
        await createUser('admin', 'admin', 'admin');
        await createUser('agent1', 'password', 'agent');
        await createUser('agent2', 'password', 'agent');
        console.log("Initial users created.");
    } catch (error) {
        console.warn("Could not create initial users (they might already exist):", error);
    }

    // Check if data already exists to prevent duplicates
    const customersSnap = await getDocs(collection(db, 'customers'));
    if (customersSnap.empty) {
        console.log("Uploading Customers...");
        initialCustomers.forEach(customer => {
            const docRef = doc(db, "customers", customer.id);
            const firestoreCustomer = {
                ...customer,
                dob: Timestamp.fromDate(new Date(customer.dob))
            };
            batch.set(docRef, firestoreCustomer);
        });
    }

    const loansSnap = await getDocs(collection(db, 'loans'));
     if (loansSnap.empty) {
        console.log("Uploading Loans...");
        initialLoans.forEach(loan => {
            const docRef = doc(db, "loans", loan.id);
            const firestoreLoan = {
                ...loan,
                startDate: Timestamp.fromDate(new Date(loan.startDate)),
                nextDueDate: Timestamp.fromDate(new Date(loan.nextDueDate)),
                collections: loan.collections.map(c => ({...c, date: Timestamp.fromDate(new Date(c.date))}))
            };
            batch.set(docRef, firestoreLoan);
        });
    }

    const investmentsSnap = await getDocs(collection(db, 'investments'));
    if (investmentsSnap.empty) {
        console.log("Uploading Investments...");
        initialInvestments.forEach(investment => {
            const docRef = doc(db, "investments", investment.id);
            const firestoreInvestment = {
                ...investment,
                date: Timestamp.fromDate(new Date(investment.date))
            };
            batch.set(docRef, firestoreInvestment);
        });
    }

    const expensesSnap = await getDocs(collection(db, 'expenses'));
    if (expensesSnap.empty) {
        console.log("Uploading Expenses...");
        initialExpenses.forEach(expense => {
            const docRef = doc(db, "expenses", expense.id);
            const firestoreExpense = {
                ...expense,
                date: Timestamp.fromDate(new Date(expense.date))
            };
            batch.set(docRef, firestoreExpense);
        });
    }

    return batch.commit().catch(err => {
        // This is a generic catch for the whole batch.
        // It's hard to know which specific operation failed.
        // A more granular approach would be needed if specific errors are required.
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: 'batch-write',
            operation: 'write'
        }));
        throw err;
    });
};

export const resetAllData = async (): Promise<void> => {
    const db = getFirestoreDB();
    const collectionsToReset = ['customers', 'loans', 'investments', 'expenses'];
    const batch = writeBatch(db);

    for (const collectionName of collectionsToReset) {
        const collectionRef = collection(db, collectionName);
        try {
            const snapshot = await getDocs(collectionRef);
            snapshot.docs.forEach(doc => {
                batch.delete(doc.ref);
            });
        } catch (error) {
            console.error(`Error fetching documents from ${collectionName}:`, error);
            // If we can't even read the collection, we probably can't delete either.
            // We can throw an error here to stop the process.
            throw new Error(`Failed to access the '${collectionName}' collection. Check Firestore security rules.`);
        }
    }
    
    return batch.commit().catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: 'batch-delete',
            operation: 'delete',
        }));
        throw err;
    });
}


// Generic function to convert Firestore Timestamps to JS Dates
const convertTimestamps = (data: any) => {
    const revived: any = {};
    for (const key in data) {
        if (data[key] instanceof Timestamp) {
            revived[key] = data[key].toDate();
        } else if (key === 'collections' && Array.isArray(data[key])) {
             revived[key] = data[key].map((c: any) => ({...c, date: c.date instanceof Timestamp ? c.date.toDate() : new Date(c.date) }));
        }
        else {
            revived[key] = data[key];
        }
    }
    return revived;
}


// --- Customer Functions ---
export const getCustomers = async (): Promise<Customer[]> => {
  const db = getFirestoreDB();
  const customersCol = collection(db, 'customers');
  const customerSnapshot = await getDocs(customersCol);
  const customerList = customerSnapshot.docs.map(doc => convertTimestamps({ id: doc.id, ...doc.data() }) as Customer);
  return customerList;
}

export const getCustomerById = async (id: string): Promise<Customer | undefined> => {
  const db = getFirestoreDB();
  const customerDoc = doc(db, 'customers', id);
  const customerSnapshot = await getDoc(customerDoc);
  if (customerSnapshot.exists()) {
    return convertTimestamps({ id: customerSnapshot.id, ...customerSnapshot.data() }) as Customer;
  }
  return undefined;
}

export const addCustomer = async (customerData: Omit<Customer, 'id'>): Promise<Customer> => {
    const db = getFirestoreDB();
    const customersCol = collection(db, 'customers');
    const snapshot = await getDocs(customersCol);
    const existingIds = snapshot.docs.map(d => parseInt(d.id.replace('CUST', ''), 10) || 0);
    const maxId = Math.max(0, ...existingIds);
    const newId = `CUST${(maxId + 1).toString().padStart(3, '0')}`;

    const dataToSave = {
        id: newId,
        ...customerData,
        dob: Timestamp.fromDate(customerData.dob)
    };

    const docRef = doc(db, "customers", newId);
    await setDoc(docRef, dataToSave).catch(err => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: customersCol.path,
                operation: 'create',
                requestResourceData: dataToSave
            } satisfies SecurityRuleContext));
            throw err;
        });

    const newCustomer = { ...customerData, id: newId };
    return newCustomer;
}

export const deleteCustomer = async (customerId: string): Promise<void> => {
    const db = getFirestoreDB();
    const loansRef = collection(db, 'loans');
    const q = query(loansRef, where('status', 'in', ['Active', 'Overdue', 'Pending']), where('groupMembers', 'array-contains', customerId));
    const activeLoanSnap = await getDocs(q);

    if (!activeLoanSnap.empty) {
         throw new Error("Cannot delete customer. They are part of an active, pending, or overdue loan.");
    }
    
    // Check individual loans
    const q2 = query(loansRef, where('status', 'in', ['Active', 'Overdue', 'Pending']), where('customerId', '==', customerId));
    const activeLoanSnap2 = await getDocs(q2);
    if (!activeLoanSnap2.empty) {
         throw new Error("Cannot delete customer. They have an active, pending, or overdue loan.");
    }
    
    const customerDocRef = doc(db, 'customers', customerId);
    return deleteDoc(customerDocRef)
        .catch(err => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: customerDocRef.path,
                operation: 'delete'
            } satisfies SecurityRuleContext));
            throw err;
        });
};


// --- Loan Functions ---
export const getLoans = async (): Promise<Loan[]> => {
  const db = getFirestoreDB();
  const loansCol = collection(db, 'loans');
  const loanSnapshot = await getDocs(loansCol);
  const loanList = loanSnapshot.docs.map(doc => convertTimestamps({ id: doc.id, ...doc.data() }) as Loan);
  return loanList;
}

export const getLoansByCustomerId = async (customerId: string): Promise<Loan[]> => {
    const db = getFirestoreDB();
    const loansRef = collection(db, 'loans');

    const individualQuery = query(loansRef, where('customerId', '==', customerId));
    const groupQuery = query(loansRef, where('groupMembers', 'array-contains', customerId));
    
    const [individualSnap, groupSnap] = await Promise.all([
        getDocs(individualQuery),
        getDocs(groupQuery)
    ]);
    
    const loans: Record<string, Loan> = {};

    individualSnap.forEach(doc => {
        loans[doc.id] = convertTimestamps({ id: doc.id, ...doc.data() }) as Loan;
    });
    groupSnap.forEach(doc => {
        loans[doc.id] = convertTimestamps({ id: doc.id, ...doc.data() }) as Loan;
    });

    return Object.values(loans);
};

export const getLoanById = async (id: string): Promise<Loan | undefined> => {
  const db = getFirestoreDB();
  const loanDocRef = doc(db, 'loans', id);
  const loanSnapshot = await getDoc(loanDocRef);

  if (loanSnapshot.exists()) {
      return convertTimestamps({ id: loanSnapshot.id, ...loanSnapshot.data() }) as Loan;
  } 
  
  // Also check by tempId
  const loansRef = collection(db, 'loans');
  const q = query(loansRef, where('tempId', '==', id));
  const tempIdSnap = await getDocs(q);
  if (!tempIdSnap.empty) {
    const doc = tempIdSnap.docs[0];
    return convertTimestamps({ id: doc.id, ...doc.data() }) as Loan;
  }
  
  return undefined;
}

type NewLoanData = Omit<Loan, 'id' | 'status' | 'startDate' | 'nextDueDate' | 'collections' | 'totalCollected' | 'outstanding' | 'overdueAmount'>;

export const addLoan = async (loanData: NewLoanData): Promise<Loan> => {
    const db = getFirestoreDB();
    const tempId = `TEMP-${Date.now()}`;
    const startDate = new Date();
    const nextDueDate = new Date();
    nextDueDate.setDate(startDate.getDate() + 7);

    // Base loan object with common fields
    const newLoanBase = {
        tempId: tempId,
        loanType: loanData.loanType,
        loanAmount: loanData.loanAmount,
        repaymentAmount: loanData.repaymentAmount,
        repaymentWeeks: loanData.repaymentWeeks,
        interestRate: loanData.interestRate,
        docCharges: loanData.docCharges,
        insuranceCharges: loanData.insuranceCharges,
        disbursalAmount: loanData.disbursalAmount,
        status: 'Pending' as const,
        startDate: startDate,
        nextDueDate: nextDueDate,
        collections: [],
        totalCollected: 0,
        outstanding: loanData.repaymentAmount,
        overdueAmount: 0,
    };

    let dataToSave: any;
    let newLoan: Omit<Loan, 'id'>;

    if (loanData.loanType === 'Group') {
        newLoan = {
            ...newLoanBase,
            customerId: loanData.groupLeader!,
            groupName: loanData.groupName,
            groupLeader: loanData.groupLeader,
            groupSize: loanData.groupSize,
            groupMembers: loanData.groupMembers,
        };
    } else {
        newLoan = {
            ...newLoanBase,
            customerId: loanData.customerId!,
        };
    }

    dataToSave = {
        ...newLoan,
        startDate: Timestamp.fromDate(startDate),
        nextDueDate: Timestamp.fromDate(nextDueDate),
    };
    
    // Remove undefined fields that shouldn't be saved for individual loans
    if (newLoan.loanType === 'Individual') {
        delete dataToSave.groupName;
        delete dataToSave.groupLeader;
        delete dataToSave.groupSize;
        delete dataToSave.groupMembers;
    }

    const loansCol = collection(db, 'loans');
    const docRef = await addDoc(loansCol, dataToSave)
        .catch(err => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: loansCol.path,
                operation: 'create',
                requestResourceData: dataToSave
            } satisfies SecurityRuleContext));
            throw err;
        });

    return { id: docRef.id, ...newLoan };
};

export const approveLoan = async (tempLoanId: string, newLoanId: string): Promise<Loan | undefined> => {
    const db = getFirestoreDB();
    
    // Check if the new ID already exists
    const newDocRef = doc(db, 'loans', newLoanId);
    const newDocSnap = await getDoc(newDocRef);
    if(newDocSnap.exists()) {
        throw new Error("This Loan ID is already in use. Please choose a unique ID.");
    }
    
    // Find the pending loan by its tempId
    const loansRef = collection(db, 'loans');
    const q = query(loansRef, where('tempId', '==', tempLoanId));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        throw new Error("Pending loan not found.");
    }
    
    const pendingDoc = snapshot.docs[0];
    const pendingLoanData = pendingDoc.data();

    // Create new document with permanent ID and delete the old one
    const updatedLoanData = {
        ...pendingLoanData,
        id: newLoanId,
        status: 'Active' as const,
    };
    
    const batch = writeBatch(db);
    batch.set(newDocRef, updatedLoanData); // Create the new document
    batch.delete(pendingDoc.ref); // Delete the old temporary document
    
    await batch.commit().catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `batch-approve-loan-${newLoanId}`,
            operation: 'write',
            requestResourceData: updatedLoanData
        } satisfies SecurityRuleContext));
        throw err;
    });

    return convertTimestamps(updatedLoanData) as Loan;
};

export const rejectLoan = async (tempLoanId: string): Promise<Loan | undefined> => {
    const db = getFirestoreDB();
    
    const loansRef = collection(db, 'loans');
    const q = query(loansRef, where('tempId', '==', tempLoanId));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
        throw new Error("Pending loan not found.");
    }
    
    const loanRef = snapshot.docs[0].ref;
    const dataToUpdate = { status: 'Rejected' };
    
    await updateDoc(loanRef, dataToUpdate).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: loanRef.path,
            operation: 'update',
            requestResourceData: dataToUpdate
        } satisfies SecurityRuleContext));
        throw err;
    });
    
    const updatedDoc = await getDoc(loanRef);
    return convertTimestamps({ id: updatedDoc.id, ...updatedDoc.data() }) as Loan;
}

export const precloseLoan = async (loanId: string): Promise<Loan | undefined> => {
    const db = getFirestoreDB();
    const loanRef = doc(db, 'loans', loanId);
    const dataToUpdate = { status: 'Closed', outstanding: 0 };
    
    await updateDoc(loanRef, dataToUpdate).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: loanRef.path,
            operation: 'update',
            requestResourceData: dataToUpdate
        } satisfies SecurityRuleContext));
        throw err;
    });
    
    const updatedDoc = await getDoc(loanRef);
    return convertTimestamps({ id: updatedDoc.id, ...updatedDoc.data() }) as Loan;
}

export const deleteLoan = async (loanId: string): Promise<void> => {
    const db = getFirestoreDB();
    const loanRef = doc(db, 'loans', loanId);
    return deleteDoc(loanRef).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: loanRef.path,
            operation: 'delete'
        } satisfies SecurityRuleContext));
        throw err;
    });
};

export const addCollection = async (loanId: string, amount: number): Promise<Loan> => {
    const db = getFirestoreDB();
    const loanRef = doc(db, 'loans', loanId);
    const loanSnap = await getDoc(loanRef);

    if (!loanSnap.exists()) {
        throw new Error("Loan not found.");
    }

    const loan = convertTimestamps(loanSnap.data()) as Loan;

    const newCollection = { date: Timestamp.fromDate(new Date()), amount };
    
    const totalCollected = (loan.totalCollected || 0) + amount;
    const outstanding = loan.repaymentAmount - totalCollected;

    const weeklyInstallment = loan.repaymentAmount / loan.repaymentWeeks;
    const dueAmountForCollection = loan.overdueAmount > 0 ? loan.overdueAmount + weeklyInstallment : weeklyInstallment;

    let overdueAmount = loan.overdueAmount;
    let status = loan.status;

    if (amount >= dueAmountForCollection) {
        overdueAmount = 0;
        status = 'Active';
    } else {
        overdueAmount = dueAmountForCollection - amount;
        status = 'Overdue';
    }
    
    if (outstanding <= 0) {
        status = 'Closed';
    }

    const newDueDate = new Date(loan.nextDueDate);
    newDueDate.setDate(newDueDate.getDate() + 7);

    const dataToUpdate = {
        collections: [...(loan.collections.map(c => ({...c, date: Timestamp.fromDate(new Date(c.date))}))), newCollection],
        totalCollected,
        outstanding: outstanding > 0 ? outstanding : 0,
        overdueAmount,
        status,
        nextDueDate: Timestamp.fromDate(newDueDate)
    };
    
    await updateDoc(loanRef, dataToUpdate).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: loanRef.path,
            operation: 'update',
            requestResourceData: dataToUpdate
        } satisfies SecurityRuleContext));
        throw err;
    });
    
    const updatedSnap = await getDoc(loanRef);
    return convertTimestamps({id: updatedSnap.id, ...updatedSnap.data()}) as Loan;
}

export const deleteCollection = async (loanId: string, collectionId: string): Promise<Loan> => {
    const db = getFirestoreDB();
    const loanRef = doc(db, 'loans', loanId);
    const loanSnap = await getDoc(loanRef);

    if (!loanSnap.exists()) {
        throw new Error("Loan not found to delete collection from.");
    }

    const loan = convertTimestamps(loanSnap.data()) as Loan;
    
    const collectionDateToDelete = new Date(collectionId);
    
    const collectionToDelete = loan.collections.find(c => new Date(c.date).getTime() === collectionDateToDelete.getTime());

    if (!collectionToDelete) {
        throw new Error("Collection record not found on this loan.");
    }
    
    const amountToReverse = collectionToDelete.amount;

    // Filter out the collection to be deleted
    const updatedCollections = loan.collections.filter(c => new Date(c.date).getTime() !== collectionDateToDelete.getTime());

    // Recalculate financial figures
    const newTotalCollected = loan.totalCollected - amountToReverse;
    const newOutstanding = loan.repaymentAmount - newTotalCollected;

    // This is a simplified reversal. A real-world scenario might need more complex logic
    // to recalculate overdue amounts, but for this app, we will just adjust totals.
    const dataToUpdate = {
        collections: updatedCollections.map(c => ({...c, date: Timestamp.fromDate(new Date(c.date))})),
        totalCollected: newTotalCollected,
        outstanding: newOutstanding > 0 ? newOutstanding : 0,
        status: newOutstanding <= 0 ? 'Closed' : 'Active' // Re-evaluate status
    };

    await updateDoc(loanRef, dataToUpdate).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: loanRef.path,
            operation: 'update',
            requestResourceData: dataToUpdate
        } satisfies SecurityRuleContext));
        throw err;
    });

    const updatedSnap = await getDoc(loanRef);
    return convertTimestamps({ id: updatedSnap.id, ...updatedSnap.data() }) as Loan;
};


// --- Finance Functions ---
export const getInvestments = async (): Promise<Investment[]> => {
    const db = getFirestoreDB();
    const snap = await getDocs(collection(db, 'investments'));
    return snap.docs.map(doc => convertTimestamps({ id: doc.id, ...doc.data() }) as Investment);
};

export const addInvestment = async (data: Omit<Investment, 'id' | 'date'>): Promise<Investment> => {
    const db = getFirestoreDB();
    const newInvestment = {
        date: Timestamp.now(),
        ...data,
    };
    const investmentsCol = collection(db, 'investments');
    const docRef = await addDoc(investmentsCol, newInvestment)
        .catch(err => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: investmentsCol.path,
                operation: 'create',
                requestResourceData: newInvestment
            } satisfies SecurityRuleContext));
            throw err;
        });
    return { id: docRef.id, ...convertTimestamps(newInvestment) } as Investment;
};

export const deleteInvestment = async (id: string): Promise<void> => {
    const db = getFirestoreDB();
    const investmentRef = doc(db, 'investments', id);
    return deleteDoc(investmentRef).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: investmentRef.path,
            operation: 'delete'
        } satisfies SecurityRuleContext));
        throw err;
    });
};

export const getExpenses = async (): Promise<Expense[]> => {
    const db = getFirestoreDB();
    const snap = await getDocs(collection(db, 'expenses'));
    return snap.docs.map(doc => convertTimestamps({ id: doc.id, ...doc.data() }) as Expense);
};

export const addExpense = async (data: Omit<Expense, 'id' | 'date'>): Promise<Expense> => {
    const db = getFirestoreDB();
    const newExpense = {
        date: Timestamp.now(),
        ...data,
    };
    const expensesCol = collection(db, 'expenses');
    const docRef = await addDoc(expensesCol, newExpense)
        .catch(err => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: expensesCol.path,
                operation: 'create',
                requestResourceData: newExpense
            } satisfies SecurityRuleContext));
            throw err;
        });

    return { id: docRef.id, ...convertTimestamps(newExpense) } as Expense;
};

export const deleteExpense = async (id: string): Promise<void> => {
    const db = getFirestoreDB();
    const expenseRef = doc(db, 'expenses', id);
    return deleteDoc(expenseRef).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: expenseRef.path,
            operation: 'delete'
        } satisfies SecurityRuleContext));
        throw err;
    });
};

    
