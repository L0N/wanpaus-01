import { LoanCalculator } from '../services/loanCalculator';

describe('LoanCalculator', () => {
  // Test calculateInstallment
  describe('calculateInstallment', () => {
    it('should calculate the correct installment amount', () => {
      // Test case 1: 1000 loan, 2% weekly interest, 12 weeks
      const installment1 = LoanCalculator.calculateInstallment(1000, 0.02, 12);
      expect(installment1).toBeCloseTo(92.63, 2);

      // Test case 2: 2000 loan, 2% weekly interest, 24 weeks
      const installment2 = LoanCalculator.calculateInstallment(2000, 0.02, 24);
      expect(installment2).toBeCloseTo(105.08, 2);

      // Test case 3: 500 loan, 1% weekly interest, 8 weeks
      const installment3 = LoanCalculator.calculateInstallment(500, 0.01, 8);
      expect(installment3).toBeCloseTo(65.19, 2);
    });
  });

  // Test generateAmortizationSchedule
  describe('generateAmortizationSchedule', () => {
    it('should generate a correct amortization schedule', () => {
      // Generate schedule for 1000 loan, 2% weekly interest, 4 weeks
      const schedule = LoanCalculator.generateAmortizationSchedule(1000, 0.02, 4);

      // Check schedule length
      expect(schedule.length).toBe(4);

      // Check first entry
      expect(schedule[0].period).toBe(1);
      expect(schedule[0].openingPrincipal).toBeCloseTo(1000, 2);
      expect(schedule[0].interest).toBeCloseTo(20, 2);
      expect(schedule[0].principalPayment).toBeCloseTo(schedule[0].installment - 20, 2);
      expect(schedule[0].closingPrincipal).toBeCloseTo(1000 - schedule[0].principalPayment, 2);
      expect(schedule[0].missed).toBe(false);

      // Check last entry
      expect(schedule[3].period).toBe(4);
      expect(schedule[3].closingPrincipal).toBeCloseTo(0, 2);
    });
  });

  // Test updateScheduleForMissedPayment
  describe('updateScheduleForMissedPayment', () => {
    it('should correctly update the schedule for a missed payment', () => {
      // Generate schedule for 1000 loan, 2% weekly interest, 4 weeks
      const schedule = LoanCalculator.generateAmortizationSchedule(1000, 0.02, 4);

      // Update schedule for missed payment at period 2
      const updatedSchedule = LoanCalculator.updateScheduleForMissedPayment(schedule, 2, 1000);

      // Check that period 2 is marked as missed
      expect(updatedSchedule[1].missed).toBe(true);

      // Check that newPrincipal is calculated correctly
      // newPrincipal = openingPrincipal + interest + lateFee
      const lateFee = 1000 * 0.05; // 5% of loan amount
      expect(updatedSchedule[1].newPrincipal).toBeCloseTo(
        updatedSchedule[1].openingPrincipal + updatedSchedule[1].interest + lateFee,
        2
      );

      // Check that subsequent periods are updated correctly
      expect(updatedSchedule[2].openingPrincipal).toBeCloseTo(updatedSchedule[1].newPrincipal!, 2);
    });
  });

  // Test calculateLateFee
  describe('calculateLateFee', () => {
    it('should calculate the correct late fee', () => {
      // Test case: 1000 loan, 5% late fee
      const lateFee = LoanCalculator.calculateLateFee(1000);
      expect(lateFee).toBe(50); // 5% of 1000
    });
  });

  // Test calculateTotalAmountDue
  describe('calculateTotalAmountDue', () => {
    it('should calculate the correct total amount due', () => {
      // Test case: 100 installment, 10 weeks, 50 late fee
      const totalDue = LoanCalculator.calculateTotalAmountDue(100, 10, 50);
      expect(totalDue).toBe(1050); // (100 * 10) + 50
    });
  });
});

