import config from '../config';

// Interface for Amortization Schedule Entry
export interface AmortizationEntry {
  period: number;
  openingPrincipal: number;
  interest: number;
  principalPayment: number;
  installment: number;
  closingPrincipal: number;
  missed: boolean;
  newPrincipal?: number;
}

// Loan Calculator class
export class LoanCalculator {
  // Calculate fixed installment using Excel-style formula
  static calculateInstallment(
    loanAmount: number,
    weeklyInterestRate: number,
    termWeeks: number
  ): number {
    // Formula: PMT = (PV * rate) / (1 - (1 + rate)^(-nper))
    const installment =
      (loanAmount * weeklyInterestRate) /
      (1 - Math.pow(1 + weeklyInterestRate, -termWeeks));

    // Round to 2 decimal places
    return Math.round(installment * 100) / 100;
  }

  // Generate amortization schedule
  static generateAmortizationSchedule(
    loanAmount: number,
    weeklyInterestRate: number,
    termWeeks: number
  ): AmortizationEntry[] {
    const schedule: AmortizationEntry[] = [];
    let openingPrincipal = loanAmount;
    const installment = this.calculateInstallment(
      loanAmount,
      weeklyInterestRate,
      termWeeks
    );

    for (let period = 1; period <= termWeeks; period++) {
      // Calculate interest for this period
      const interest = openingPrincipal * weeklyInterestRate;

      // Calculate principal payment
      const principalPayment = installment - interest;

      // Calculate closing principal
      const closingPrincipal = openingPrincipal - principalPayment;

      // Add entry to schedule
      schedule.push({
        period,
        openingPrincipal,
        interest,
        principalPayment,
        installment,
        closingPrincipal,
        missed: false
      });

      // Update opening principal for next period
      openingPrincipal = closingPrincipal;
    }

    return schedule;
  }

  // Calculate late fee
  static calculateLateFee(loanAmount: number): number {
    return loanAmount * (config.loan.lateFeePercentage / 100);
  }

  // Update schedule for missed payment
  static updateScheduleForMissedPayment(
    schedule: AmortizationEntry[],
    missedPeriod: number,
    loanAmount: number
  ): AmortizationEntry[] {
    // Create a copy of the schedule
    const updatedSchedule = [...schedule];

    // Calculate late fee
    const lateFee = this.calculateLateFee(loanAmount);

    // Update the missed period
    const missedEntry = updatedSchedule[missedPeriod - 1];
    missedEntry.missed = true;

    // Calculate new principal (Opening Principal + Interest + Late Fee)
    missedEntry.newPrincipal =
      missedEntry.openingPrincipal + missedEntry.interest + lateFee;

    // Update subsequent entries in the schedule
    for (let i = missedPeriod; i < updatedSchedule.length; i++) {
      const prevEntry = updatedSchedule[i - 1];
      const currentEntry = updatedSchedule[i];

      // Update opening principal based on previous entry
      currentEntry.openingPrincipal = prevEntry.missed
        ? prevEntry.newPrincipal!
        : prevEntry.closingPrincipal;

      // Recalculate interest (based on original Opening Principal, no compounding)
      // currentEntry.interest remains the same

      // Recalculate principal payment
      currentEntry.principalPayment = currentEntry.installment - currentEntry.interest;

      // Recalculate closing principal
      currentEntry.closingPrincipal =
        currentEntry.openingPrincipal - currentEntry.principalPayment;
    }

    return updatedSchedule;
  }

  // Calculate total amount due
  static calculateTotalAmountDue(
    installment: number,
    termWeeks: number,
    lateFee: number = 0
  ): number {
    return installment * termWeeks + lateFee;
  }

  // Calculate remaining balance
  static calculateRemainingBalance(
    schedule: AmortizationEntry[],
    currentPeriod: number
  ): number {
    if (currentPeriod <= 0 || currentPeriod > schedule.length) {
      throw new Error('Invalid period');
    }

    // Get the entry for the current period
    const entry = schedule[currentPeriod - 1];

    // Return the closing principal
    return entry.missed ? entry.newPrincipal! : entry.closingPrincipal;
  }

  // Calculate total interest
  static calculateTotalInterest(schedule: AmortizationEntry[]): number {
    return schedule.reduce((total, entry) => total + entry.interest, 0);
  }

  // Calculate total principal
  static calculateTotalPrincipal(loanAmount: number): number {
    return loanAmount;
  }

  // Calculate total payment
  static calculateTotalPayment(
    schedule: AmortizationEntry[],
    lateFee: number = 0
  ): number {
    const totalInstallments = schedule.reduce(
      (total, entry) => total + entry.installment,
      0
    );
    return totalInstallments + lateFee;
  }
}

