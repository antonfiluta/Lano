import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DangerZone } from './danger-zone';

describe('DangerZone', () => {
  let component: DangerZone;
  let fixture: ComponentFixture<DangerZone>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DangerZone],
    }).compileComponents();

    fixture = TestBed.createComponent(DangerZone);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
