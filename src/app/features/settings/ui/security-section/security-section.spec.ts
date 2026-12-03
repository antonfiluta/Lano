import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SecuritySection } from './security-section';

describe('SecuritySection', () => {
  let component: SecuritySection;
  let fixture: ComponentFixture<SecuritySection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SecuritySection],
    }).compileComponents();

    fixture = TestBed.createComponent(SecuritySection);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
