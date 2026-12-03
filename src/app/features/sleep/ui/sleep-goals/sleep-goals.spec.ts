import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SleepGoals } from './sleep-goals';

describe('SleepGoals', () => {
  let component: SleepGoals;
  let fixture: ComponentFixture<SleepGoals>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SleepGoals],
    }).compileComponents();

    fixture = TestBed.createComponent(SleepGoals);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
