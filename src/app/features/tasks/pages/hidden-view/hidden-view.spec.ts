import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HiddenView } from './hidden-view';

describe('HiddenView', () => {
  let component: HiddenView;
  let fixture: ComponentFixture<HiddenView>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HiddenView],
    }).compileComponents();

    fixture = TestBed.createComponent(HiddenView);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
