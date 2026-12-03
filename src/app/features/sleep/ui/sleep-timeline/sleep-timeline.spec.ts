import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SleepTimeline } from './sleep-timeline';

describe('SleepTimeline', () => {
  let component: SleepTimeline;
  let fixture: ComponentFixture<SleepTimeline>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SleepTimeline],
    }).compileComponents();

    fixture = TestBed.createComponent(SleepTimeline);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
