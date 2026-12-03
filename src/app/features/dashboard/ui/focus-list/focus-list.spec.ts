import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FocusList } from './focus-list';

describe('FocusList', () => {
  let component: FocusList;
  let fixture: ComponentFixture<FocusList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FocusList],
    }).compileComponents();

    fixture = TestBed.createComponent(FocusList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
