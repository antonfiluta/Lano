import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkloadChart } from './workload-chart';

describe('WorkloadChart', () => {
  let component: WorkloadChart;
  let fixture: ComponentFixture<WorkloadChart>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkloadChart],
    }).compileComponents();

    fixture = TestBed.createComponent(WorkloadChart);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
