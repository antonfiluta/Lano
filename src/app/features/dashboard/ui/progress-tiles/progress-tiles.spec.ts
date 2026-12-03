import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProgressTiles } from './progress-tiles';

describe('ProgressTiles', () => {
  let component: ProgressTiles;
  let fixture: ComponentFixture<ProgressTiles>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProgressTiles],
    }).compileComponents();

    fixture = TestBed.createComponent(ProgressTiles);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
