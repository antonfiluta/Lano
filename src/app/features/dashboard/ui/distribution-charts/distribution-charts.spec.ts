import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DistributionCharts } from './distribution-charts';

describe('DistributionCharts', () => {
  let component: DistributionCharts;
  let fixture: ComponentFixture<DistributionCharts>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DistributionCharts],
    }).compileComponents();

    fixture = TestBed.createComponent(DistributionCharts);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
