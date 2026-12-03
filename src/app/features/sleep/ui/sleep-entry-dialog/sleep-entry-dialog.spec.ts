import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SleepEntryDialog } from './sleep-entry-dialog';

describe('SleepEntryDialog', () => {
  let component: SleepEntryDialog;
  let fixture: ComponentFixture<SleepEntryDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SleepEntryDialog],
    }).compileComponents();

    fixture = TestBed.createComponent(SleepEntryDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
