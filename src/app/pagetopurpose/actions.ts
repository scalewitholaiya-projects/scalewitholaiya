
'use server';

import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import type { SurveyAnswers } from './types';

export async function submitSurvey(data: SurveyAnswers) {
  if (!Array.isArray(data?.consent) || !data.consent.includes('Agreed')) {
    return { success: false, error: 'Please go back and tick the consent box before submitting.' };
  }

  try {
    await addDoc(collection(db, 'pageToPurposeRegistrations'), {
      ...data,
      submittedAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error: any) {
    console.error("Error writing document: ", error);
    return { success: false, error: error.message };
  }
}
