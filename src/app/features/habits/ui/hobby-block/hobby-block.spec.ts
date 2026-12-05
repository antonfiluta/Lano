import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HobbyBlock } from './hobby-block';

describe('HobbyBlock', () => {
  let component: HobbyBlock;
  let fixture: ComponentFixture<HobbyBlock>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HobbyBlock],
    }).compileComponents();

    fixture = TestBed.createComponent(HobbyBlock);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
